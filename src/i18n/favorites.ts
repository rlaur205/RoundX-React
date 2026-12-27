import type { SupportedLocale } from './languages';

interface FavoriteLabels {
  title: string;
  add: string;
  remove: string;
  emptyTitle: string;
  emptyDescription: string;
}

export const favoriteLabels = {
  en: { title: 'Favorites', add: 'Add to favorites', remove: 'Remove from favorites',
    emptyTitle: 'No favorites yet', emptyDescription: 'Tap the heart on an athlete’s profile to save them here.' },
  es: { title: 'Favoritos', add: 'Añadir a favoritos', remove: 'Quitar de favoritos',
    emptyTitle: 'Aún no tienes favoritos', emptyDescription: 'Toca el corazón en el perfil de un atleta para guardarlo aquí.' },
  pt: { title: 'Favoritos', add: 'Adicionar aos favoritos', remove: 'Remover dos favoritos',
    emptyTitle: 'Ainda não há favoritos', emptyDescription: 'Toque no coração no perfil de um atleta para salvá-lo aqui.' },
  fr: { title: 'Favoris', add: 'Ajouter aux favoris', remove: 'Retirer des favoris',
    emptyTitle: 'Aucun favori pour le moment', emptyDescription: 'Touchez le cœur sur le profil d’un athlète pour le retrouver ici.' },
  it: { title: 'Preferiti', add: 'Aggiungi ai preferiti', remove: 'Rimuovi dai preferiti',
    emptyTitle: 'Ancora nessun preferito', emptyDescription: 'Tocca il cuore sul profilo di un atleta per salvarlo qui.' },
  de: { title: 'Favoriten', add: 'Zu Favoriten hinzufügen', remove: 'Aus Favoriten entfernen',
    emptyTitle: 'Noch keine Favoriten', emptyDescription: 'Tippe auf das Herz im Profil, um den Athleten hier zu speichern.' },
  ru: { title: 'Избранное', add: 'Добавить в избранное', remove: 'Удалить из избранного',
    emptyTitle: 'В избранном пока пусто', emptyDescription: 'Нажмите на сердце в профиле спортсмена, чтобы добавить его сюда.' },
  ar: { title: 'المفضلة', add: 'إضافة إلى المفضلة', remove: 'إزالة من المفضلة',
    emptyTitle: 'لا توجد عناصر في المفضلة بعد', emptyDescription: 'اضغط على القلب في الملف الشخصي للرياضي لحفظه هنا.' },
  ja: { title: 'お気に入り', add: 'お気に入りに追加', remove: 'お気に入りから削除',
    emptyTitle: 'お気に入りはまだありません', emptyDescription: '選手のプロフィールにあるハートをタップすると、ここに保存されます。' },
  ko: { title: '즐겨찾기', add: '즐겨찾기에 추가', remove: '즐겨찾기에서 삭제',
    emptyTitle: '아직 즐겨찾기가 없어요', emptyDescription: '선수 프로필의 하트를 눌러 여기에 저장하세요.' },
  'zh-Hans': { title: '收藏', add: '添加到收藏', remove: '取消收藏',
    emptyTitle: '暂无收藏', emptyDescription: '轻触运动员资料页上的爱心，即可将其收藏到这里。' },
  'zh-Hant': { title: '收藏', add: '加入收藏', remove: '取消收藏',
    emptyTitle: '目前沒有收藏', emptyDescription: '點一下運動員個人資料頁上的愛心，即可將其收藏在這裡。' },
  tr: { title: 'Favoriler', add: 'Favorilere ekle', remove: 'Favorilerden çıkar',
    emptyTitle: 'Henüz favori yok', emptyDescription: 'Bir sporcuyu burada saklamak için profilindeki kalbe dokun.' },
  id: { title: 'Favorit', add: 'Tambahkan ke favorit', remove: 'Hapus dari favorit',
    emptyTitle: 'Belum ada favorit', emptyDescription: 'Ketuk ikon hati di profil atlet untuk menyimpannya di sini.' },
  hi: { title: 'पसंदीदा', add: 'पसंदीदा में जोड़ें', remove: 'पसंदीदा से हटाएँ',
    emptyTitle: 'अभी कोई पसंदीदा नहीं है', emptyDescription: 'किसी एथलीट को यहाँ सहेजने के लिए उनकी प्रोफ़ाइल में दिल के निशान पर टैप करें।' },
  pl: { title: 'Ulubione', add: 'Dodaj do ulubionych', remove: 'Usuń z ulubionych',
    emptyTitle: 'Brak ulubionych', emptyDescription: 'Dotknij serca w profilu zawodnika, aby zapisać go tutaj.' },
} satisfies Record<SupportedLocale, FavoriteLabels>;
