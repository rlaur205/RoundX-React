Pod::Spec.new do |s|
  s.name = 'RoundXLiveActivities'
  s.version = '1.0.0'
  s.summary = 'RoundX ActivityKit bridge'
  s.description = 'Starts, resynchronizes and ends RoundX Live Activities.'
  s.homepage = 'https://github.com/rlaur205/RoundX-React'
  s.license = { :type => 'MIT' }
  s.author = 'RoundX'
  s.source = { :git => 'https://github.com/rlaur205/RoundX-React.git' }
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.0'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
