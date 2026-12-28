const fs = require('node:fs');
const path = require('node:path');
const { IOSConfig, withEntitlementsPlist, withInfoPlist, withXcodeProject } = require('expo/config-plugins');

const targetName = 'RoundXLiveActivity';
const sources = ['FightActivityAttributes.swift', 'FightActivityWidget.swift', 'FightActivityViews.swift', 'FightActivityPreviews.swift'];
const resources = ['Assets.xcassets'];

module.exports = function withLiveActivities(config) {
  const bundleIdentifier = `${config.ios.bundleIdentifier}.LiveActivity`;
  const eas = config.extra?.eas;
  const build = eas?.build;
  const experimental = build?.experimental;
  const ios = experimental?.ios;
  config.extra = {
    ...config.extra,
    eas: {
      ...eas,
      build: {
        ...build,
        experimental: {
          ...experimental,
          ios: {
            ...ios,
            appExtensions: [
              ...(ios?.appExtensions ?? []).filter((extension) => extension.targetName !== targetName),
              { targetName, bundleIdentifier },
            ],
          },
        },
      },
    },
  };

  config = withEntitlementsPlist(config, (mod) => {
    mod.modResults['aps-environment'] ??= 'development';
    return mod;
  });

  config = withInfoPlist(config, (mod) => {
    mod.modResults.NSSupportsLiveActivities = true;
    return mod;
  });

  return withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const destination = path.join(mod.modRequest.platformProjectRoot, targetName);
    fs.cpSync(path.join(__dirname, 'widget'), destination, { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'ios', sources[0]), path.join(destination, sources[0]));

    const app = project.getTarget('com.apple.product-type.application');
    const existing = project.pbxTargetByName(`"${targetName}"`);
    const objects = project.hash.project.objects;
    // node-xcode only adds the implicit dependency when these sections already exist.
    objects.PBXContainerItemProxy ??= {};
    objects.PBXTargetDependency ??= {};
    const added = existing ? null : project.addTarget(targetName, 'app_extension', targetName, bundleIdentifier);
    const target = existing ?? added.pbxNativeTarget;
    const appConfigurations = Object.fromEntries(
      IOSConfig.XcodeUtils.getBuildConfigurationsForListId(project, app.target.buildConfigurationList)
        .map(([, entry]) => [entry.name, entry.buildSettings]),
    );
    for (const [, entry] of IOSConfig.XcodeUtils.getBuildConfigurationsForListId(project, target.buildConfigurationList)) {
      const appSettings = appConfigurations[entry.name];
      Object.assign(entry.buildSettings, {
        APPLICATION_EXTENSION_API_ONLY: 'YES',
        CURRENT_PROJECT_VERSION: appSettings.CURRENT_PROJECT_VERSION ?? mod.ios?.buildNumber ?? '1',
        INFOPLIST_FILE: `${targetName}/Info.plist`,
        IPHONEOS_DEPLOYMENT_TARGET: mod.ios?.deploymentTarget ?? appSettings.IPHONEOS_DEPLOYMENT_TARGET ?? '16.4',
        MARKETING_VERSION: appSettings.MARKETING_VERSION ?? mod.version ?? '1.0.0',
        PRODUCT_BUNDLE_IDENTIFIER: bundleIdentifier,
        SWIFT_VERSION: '5.0',
        TARGETED_DEVICE_FAMILY: appSettings.TARGETED_DEVICE_FAMILY ?? '"1,2"',
      });
      if (entry.name === 'Debug') entry.buildSettings.SWIFT_ACTIVE_COMPILATION_CONDITIONS = '"DEBUG $(inherited)"';
      if (appSettings.DEVELOPMENT_TEAM) entry.buildSettings.DEVELOPMENT_TEAM = appSettings.DEVELOPMENT_TEAM;
    }
    if (existing) return mod;

    const targetId = added.uuid;
    const files = [...sources, ...resources];
    const phases = [
      project.addBuildPhase(sources.map((file) => `${targetName}/${file}`), 'PBXSourcesBuildPhase', 'Sources', targetId),
      project.addBuildPhase(resources.map((file) => `${targetName}/${file}`), 'PBXResourcesBuildPhase', 'Resources', targetId),
    ];
    const group = project.addPbxGroup([], targetName, targetName);
    phases.flatMap(({ buildPhase }) => buildPhase.files).forEach(({ value }, index) => {
      const { fileRef } = objects.PBXBuildFile[value];
      const reference = objects.PBXFileReference[fileRef];
      reference.path = files[index];
      for (const key of Object.keys(reference)) {
        if (reference[key] === undefined) delete reference[key];
      }
      group.pbxGroup.children.push({ value: fileRef, comment: files[index] });
    });
    const { firstProject } = project.getFirstProject();
    project.addToPbxGroup(group.uuid, firstProject.mainGroup);

    const embed = app.target.buildPhases
      .map(({ value }) => objects.PBXCopyFilesBuildPhase?.[value])
      .find((phase) => phase?.files.some(({ value }) => objects.PBXBuildFile[value]?.fileRef === target.productReference));
    if (!embed) throw new Error('The RoundX Live Activity extension could not be embedded.');
    embed.name = '"Embed App Extensions"';
    const embeddedProduct = embed.files.find(({ value }) => objects.PBXBuildFile[value]?.fileRef === target.productReference);
    objects.PBXBuildFile[embeddedProduct.value].settings = { ATTRIBUTES: ['RemoveHeadersOnCopy'] };
    return mod;
  });
};
