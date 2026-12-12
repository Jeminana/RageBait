import type { Motion } from "./game.ts";
import { motions } from "./motions.ts";
import type { Language } from "./opponent.ts";

type LocalMotion = [category: string, title: string, ...angles: [keywords: string, agree: string, disagree: string][]];
const playMotions: Record<Language, Record<string, LocalMotion>> = {
  en: {
    pets: ["Everyday life", "Cats are better pets than dogs.",
      ["space apartment flat indoors", "A cat can be a better fit if you live in a small apartment. You can make room for play without needing a yard.", "A dog gives you a reason to get outside. If you want company on walks, that's a better fit than a pet that stays indoors."],
      ["time work schedule walks routine", "If your schedule changes every week, a cat's routine can be easier to fit around it. Playtime can happen indoors whenever you're home.", "A dog's routine is part of the appeal. A regular walk can be a time you look forward to together."],
      ["company affection play quiet", "I like a pet that can sit nearby while I read. Quiet company can mean just as much as a big welcome at the door.", "I'd pick a pet I can train and play games with. Sharing activities matters more to me than quiet company."],
    ],
    love: ["Relationships", "It is better to love than to be loved.",
      ["choice meaning giving care", "Loving someone lets you choose how to show up for them. That can give everyday actions a sense of purpose.", "Being cared for can give you room to rest and ask for help. It matters to know someone will show up for you, too."],
      ["security trust support lonely", "You can act on love even when you can't control how someone feels about you. I'd rather put my energy into what I can choose.", "I'd rather feel secure with someone who consistently cares for me. Loving someone alone doesn't give me that reassurance."],
      ["effort time balance mutual", "Think of visiting someone who lives alone. Making the effort can be rewarding even when they can't return the favor.", "If you're always the one making the effort, you can feel alone even in a relationship. Being loved means someone makes time for you as well."],
    ],
    proverb: ["Proverb", "Blood is thicker than water.",
      ["family history memories friends", "Family often shares years of experiences that are hard to replace. That history can give relatives a reason to stick together through a disagreement.", "A friend who listens and keeps showing up can be closer than a relative you hardly know. Shared history can be built outside your family."],
      ["loyalty support trouble help", "When a relative needs help, a sense of family duty can get people to act even when it's inconvenient.", "I would trust the person who has helped before. Being related tells me less than seeing who actually shows up."],
      ["trust choice distance harm", "Relatives can drift apart and still feel a reason to reconnect later. That lasting connection is why I'd give family a special place.", "Kinship doesn't repair a broken promise. Sometimes the healthiest choice is to set a boundary and rely on people who respect it."],
    ],
  },
  ko: {
    pets: ["일상", "반려동물로는 개보다 고양이가 더 좋다.",
      ["공간 아파트 실내 마당", "작은 아파트에서는 고양이와 지내기 더 편할 수 있어요. 마당이 없어도 집 안에 놀 공간을 마련할 수 있잖아요.", "함께 밖에 나가고 싶다면 개가 더 잘 맞아요. 산책할 때 곁에 있어 주는 반려동물이 좋거든요."],
      ["시간 일정 산책 생활", "퇴근 시간이 매일 다르면 정해진 시간에 산책하기 어려워요. 고양이와는 집에 돌아와서 놀아 줄 수 있어요.", "정해진 산책 시간이 오히려 장점이에요. 매일 함께 바깥에 나가는 즐거움이 있잖아요."],
      ["교감 놀이 애정 조용히", "책을 읽을 때 옆에 조용히 앉아 있는 것만으로도 든든해요. 같이 있는 방식이 꼭 활발할 필요는 없어요.", "저는 함께 뛰고 놀이를 배울 수 있는 반려동물이 좋아요. 무언가를 같이 한다는 점에서 개가 더 잘 맞아요."],
    ],
    love: ["관계", "사랑받는 것보다 사랑하는 것이 더 좋다.",
      ["선택 의미 마음 돌봄", "누군가를 사랑하면 그 사람을 위해 무엇을 할지 스스로 선택할 수 있어요. 작은 행동에도 의미가 생겨요.", "나를 챙겨 주는 사람이 있으면 힘들 때 도움을 청할 수 있어요. 내가 지칠 때 기대 쉴 곳이 있다는 게 중요해요."],
      ["안정 신뢰 위로 외로움", "상대의 마음은 내 뜻대로 할 수 없지만 내 마음을 어떻게 전할지는 정할 수 있어요. 내가 할 수 있는 일에 마음을 쓰고 싶어요.", "내가 사랑한다는 사실만으로는 외로움이 사라지지 않아요. 꾸준히 나를 아껴 주는 사람이 있다는 게 더 든든해요."],
      ["노력 시간 균형 관계", "혼자 사는 사람을 찾아가 시간을 함께 보낸다고 생각해 보세요. 상대가 보답하지 못해도 그 시간은 소중할 수 있어요.", "늘 한 사람만 시간과 마음을 쓰면 관계 속에서도 외로울 수 있어요. 상대도 나를 위해 시간을 내 준다는 점이 중요해요."],
    ],
    proverb: ["속담", "세 살 버릇 여든까지 간다.",
      ["어릴 때 습관 반복", "어릴 때부터 매일 하던 행동은 나중에 별생각 없이 하게 돼요. 그래서 일찍 들인 습관의 힘이 크다고 봐요.", "어릴 때 하던 행동도 상황이 바뀌면 달라질 수 있어요. 새로운 생활에 꾸준히 적응하면 다른 습관이 자리 잡을 수 있죠."],
      ["환경 학교 집 규칙", "환경이 바뀌어도 익숙한 방식부터 시도하기 쉬워요. 예를 들어 어려서부터 정리하는 습관이 있으면 새집에서도 먼저 정리할 수 있어요.", "환경이 달라지면 습관을 유지할 이유가 사라지기도 해요. 아침 수업 때문에 일찍 일어나던 사람도 야간 근무를 하면 생활이 달라지잖아요."],
      ["의지 변화 연습 계기", "새 습관을 들여도 바쁘거나 힘들면 예전 방식으로 돌아갈 수 있어요. 오래 반복한 행동일수록 쉽게 사라지지 않아요.", "처음에는 어려워도 행동을 작게 나눠 꾸준히 연습하면 달라질 수 있어요. 어릴 때 그랬다는 이유만으로 앞으로도 같다고 볼 수는 없어요."],
    ],
  },
  ms: {
    pets: ["Kehidupan harian", "Kucing ialah haiwan peliharaan yang lebih baik daripada anjing.",
      ["ruang rumah pangsapuri halaman", "Kalau tinggal di pangsapuri kecil, kucing lebih sesuai bagi saya. Kita boleh sediakan tempat bermain dalam rumah walaupun tiada halaman.", "Kalau saya mahu teman untuk keluar berjalan, saya pilih anjing. Ruang dalam rumah bukan satu-satunya perkara yang patut dipertimbangkan."],
      ["masa kerja jadual rutin", "Kalau waktu kerja kerap berubah, saya masih boleh bermain dengan kucing bila balik. Saya tak perlu tetapkan waktu untuk membawanya berjalan.", "Rutin berjalan dengan anjing boleh jadi bahagian hari yang kita nanti-nantikan. Bagi saya, rutin itu satu kelebihan."],
      ["teman kasih main tenang", "Saya suka ada teman yang duduk dekat ketika saya membaca. Bagi saya, ditemani dalam suasana tenang pun cukup.", "Saya lebih suka haiwan yang boleh diajak berlari dan bermain. Saya pilih anjing sebab saya mahukan aktiviti yang boleh dibuat bersama."],
    ],
    love: ["Hubungan", "Lebih baik mencintai daripada dicintai.",
      ["pilihan makna memberi menjaga", "Apabila kita mencintai seseorang, kita boleh pilih cara untuk menjaganya. Perkara kecil seperti bertanya khabar pun jadi bermakna.", "Apabila ada orang yang menjaga kita, kita boleh meminta bantuan ketika penat. Rasa disayangi itu sendiri penting."],
      ["selamat percaya sokongan sunyi", "Saya tak boleh tentukan perasaan orang lain, tapi saya boleh pilih cara menunjukkan kasih sayang. Saya lebih rela tumpu pada pilihan itu.", "Saya lebih tenang apabila tahu ada orang yang sentiasa mengambil berat. Perasaan saya terhadap mereka sahaja tidak memberi rasa selamat yang sama."],
      ["usaha masa hubungan balas", "Bayangkan melawat seseorang yang tinggal bersendirian. Masa bersama masih berharga walaupun dia tidak mampu membalas kebaikan itu.", "Kalau seorang sahaja yang berusaha, dia boleh berasa sunyi walaupun dalam hubungan. Dicintai bermakna ada orang yang turut meluangkan masa untuk kita."],
    ],
    proverb: ["Peribahasa", "Air dicincang tiada putus.",
      ["keluarga adik beradik kenangan", "Adik-beradik boleh bergaduh dan masih ingat pengalaman yang mereka lalui bersama. Kenangan itu boleh menjadi sebab untuk berbaik semula.", "Sejarah bersama tak semestinya cukup untuk memulihkan hubungan. Kalau pergaduhan yang sama terus berulang, ada orang yang memilih untuk menjauh."],
      ["masalah bantuan susah sokongan", "Ketika ada masalah, saudara yang sudah lama tidak bercakap pun mungkin datang membantu. Bagi saya, itulah tanda ikatan keluarga masih ada.", "Bantuan datang daripada orang yang sanggup hadir. Kadang-kadang kawan lebih boleh diharap daripada saudara yang hanya menghubungi kita apabila ada keperluan."],
      ["kepercayaan maaf jarak batas", "Pergaduhan tak semestinya pengakhiran hubungan. Apabila kedua-dua pihak sudah tenang, pertalian keluarga boleh memberi sebab untuk mula bercakap semula.", "Hubungan hanya pulih apabila orang yang terlibat sanggup berubah. Jika kepercayaan terus dilanggar, menjaga jarak boleh jadi pilihan yang lebih baik."],
    ],
  },
};

function toMotion(id: string, [category, title, ...angles]: LocalMotion): Motion {
  return { id, category, title, angles: angles.map(([keywords, agree, disagree]) =>
    ({ keywords: keywords.split(" "), argument: { agree, disagree } })) };
}

export function localizedPlayMotions(language: Language): Motion[] {
  return Object.entries(playMotions[language]).map(([id, motion]) => toMotion(id, motion));
}

export function isPlayMotion(id: unknown): boolean {
  return typeof id === "string" && Object.hasOwn(playMotions.en, id);
}

export const proverbMeaning: Record<Language, string> = {
  en: "Family bonds are stronger than friendships.",
  ko: "어릴 때 생긴 습관은 어른이 되어도 고치기 어렵다.",
  ms: "Ikatan kekeluargaan tetap kukuh walaupun berlaku pergaduhan.",
};

export function motionStatement(motion: Motion, language: Language) {
  return motion.id === "proverb" ? proverbMeaning[language] : motion.title;
}
const localized: Record<"ko" | "ms", Record<string, LocalMotion>> = {
  ko: {
    workweek: ["일", "주 4일 근무제를 기본으로 해야 한다.",
      ["휴식 회복 피로 시간", "휴일이 하루 늘면 충분히 쉴 수 있습니다. 불필요한 회의를 줄이면 중요한 일에 집중할 시간이 생깁니다.", "일이 줄지 않으면 나흘 동안 더 오래 일하게 됩니다. 피로를 줄이려면 업무량부터 조정해야 합니다."],
      ["교대 인력 고객 서비스", "교대 일정을 나누면 직원은 나흘 일하고도 팀은 닷새 동안 고객을 응대할 수 있습니다.", "교대 근무에는 역할별로 훈련된 인력이 필요합니다. 작은 팀은 서비스를 유지하려고 인력을 더 뽑아야 할 수 있습니다."],
      ["성과 임금 비용 생산성", "나흘 근무를 기본으로 하면 시간보다 성과에 집중할 수 있습니다. 상시 근무가 필요한 업무에는 예외를 둘 수 있습니다.", "근무 시간 자체가 서비스인 직종도 있습니다. 사무직에 맞는 기본 규칙은 매장이나 돌봄 시설의 비용을 높일 수 있습니다."],
    ],
    phones: ["교육", "학교는 수업 중 휴대전화 사용을 금지해야 한다.",
      ["집중 알림 방해 학습", "휴대전화를 치워 두면 반 전체가 수업에 집중하기 쉽습니다. 알림 하나도 주변 학생을 방해할 수 있습니다.", "무음 모드를 사용하게 하고 방해가 생길 때 대응할 수 있습니다. 일괄 금지는 유용한 학습 도구까지 막습니다."],
      ["접근성 도구 번역 지원", "번역과 접근성 지원에는 예외를 명시하면 됩니다. 일반적인 사용을 두고 교사가 매번 협상할 필요가 없어집니다.", "예외를 신청하려면 도움이 필요한 이유를 드러내야 할 수 있습니다. 수업에 계획적으로 사용하면 모두에게 같은 도구가 주어집니다."],
      ["비상 가족 연락 안전", "가족은 교무실을 통해 연락할 수 있습니다. 비상시 교사가 휴대전화를 돌려줄 수 있도록 가까이에 보관하면 됩니다.", "비상 상황에는 교무실 전화가 밀릴 수 있습니다. 무음으로 지니고 있으면 필요할 때 가족에게 직접 연락할 수 있습니다."],
    ],
    feeds: ["기술", "소셜 미디어 피드는 시간순으로 표시하는 것을 기본으로 해야 한다.",
      ["선택 주의 순위 통제", "시간순으로 보면 팔로우하는 계정의 글을 언제 볼지 예측하기 쉽습니다. 추천이 필요하면 다른 보기로 바꿀 수 있습니다.", "순위 방식은 사용자가 보고 싶어 하는 글을 먼저 보여 줄 수 있습니다. 시간순에서는 자주 올리는 계정이 화면을 차지하기 쉽습니다."],
      ["발견 창작자 추천 노출", "새 창작자를 찾는 기능은 별도 탭에 둘 수 있습니다. 기본 피드는 읽기 쉽게 유지할 수 있습니다.", "별도의 발견 탭은 눈에 잘 띄지 않을 수 있습니다. 기본 피드의 관련 추천은 새 창작자에게 독자를 만날 기회를 줍니다."],
      ["뉴스 시간 사건 게시물", "실시간 사건은 시간순에서 진행 상황을 따라가기 쉽습니다. 순위 방식에서는 어제의 반응이 오늘의 정정보다 앞에 나올 수 있습니다.", "시간순에서는 중요한 새 소식도 게시물이 몰리면 묻힐 수 있습니다. 순위 방식은 유용한 요약을 앞에 유지할 수 있습니다."],
    ],
  },
  ms: {
    workweek: ["Kerja", "Minggu kerja empat hari patut dijadikan amalan biasa.",
      ["rehat masa letih pulih mesyuarat", "Sehari cuti tambahan memberi masa untuk berehat. Pasukan boleh mengurangkan mesyuarat yang kurang penting untuk menjaga mutu kerja.", "Jadual yang lebih singkat boleh memadatkan beban yang sama ke dalam hari yang lebih panjang. Mengurangkan beban kerja terus menangani punca keletihan."],
      ["liputan kakitangan pelanggan syif", "Syif berselang membolehkan pasukan melayan pelanggan selama lima hari walaupun setiap orang bekerja empat hari.", "Syif berselang memerlukan kakitangan terlatih bagi setiap peranan. Pasukan kecil mungkin perlu mengambil pekerja tambahan untuk mengekalkan perkhidmatan."],
      ["hasil gaji kos produktiviti jam", "Jadual empat hari menggalakkan penilaian berdasarkan hasil kerja. Pengecualian boleh dibuat untuk tugas yang memerlukan liputan tambahan.", "Sesetengah kerja bernilai kerana tempoh perkhidmatannya. Jadual yang sesuai untuk pejabat boleh menaikkan kos kedai atau pusat jagaan."],
    ],
    phones: ["Pendidikan", "Sekolah patut melarang penggunaan telefon semasa kelas.",
      ["perhatian notifikasi tumpuan gangguan pembelajaran", "Menyimpan telefon membantu seluruh kelas menumpukan perhatian. Satu notifikasi juga boleh mengganggu murid berdekatan.", "Sekolah boleh mewajibkan mod senyap dan menangani penggunaan yang mengganggu. Larangan menyeluruh turut menghapuskan alat pembelajaran yang berguna."],
      ["akses alat terjemahan bantuan", "Sekolah boleh memberi pengecualian yang jelas untuk terjemahan dan akses. Guru dapat menumpukan perhatian pada pengajaran.", "Permohonan pengecualian mungkin memaksa murid menjelaskan keperluan peribadi. Penggunaan yang dirancang membolehkan semua murid mendapat alat yang sama."],
      ["kecemasan ibu bapa keluarga hubungan keselamatan", "Keluarga boleh menghubungi kelas melalui pejabat. Telefon boleh disimpan berdekatan supaya guru dapat memulangkannya semasa kecemasan.", "Talian pejabat boleh menjadi sesak ketika kecemasan. Telefon dalam mod senyap membolehkan murid menghubungi keluarga secara langsung jika perlu."],
    ],
    feeds: ["Teknologi", "Suapan media sosial patut dipaparkan mengikut urutan masa secara lalai.",
      ["pilihan perhatian kedudukan kawalan", "Urutan masa membolehkan pengguna menjangka cara siaran dipaparkan. Mereka boleh memilih paparan lain apabila mahukan cadangan.", "Sistem kedudukan boleh mendahulukan siaran yang ingin dilihat pengguna. Akaun yang kerap menyiarkan kandungan mudah menguasai suapan mengikut masa."],
      ["penemuan pencipta capaian cadangan", "Cadangan boleh dipaparkan dalam tab berasingan. Pengguna masih boleh menemui pencipta baharu sambil mengekalkan suapan utama yang mudah dibaca.", "Tab penemuan berasingan mudah diabaikan. Cadangan yang berkaitan dalam suapan utama membantu pencipta baharu mencapai pembaca."],
      ["berita masa acara kemas kini siaran", "Urutan masa memudahkan pengguna mengikuti perkembangan acara langsung. Sistem kedudukan boleh meletakkan reaksi semalam di hadapan pembetulan hari ini.", "Banyak siaran baharu boleh menenggelamkan kemas kini penting. Sistem kedudukan boleh mengekalkan ringkasan yang berguna di tempat yang mudah dilihat."],
    ],
  },
};

export const keyboardWarriorMalayArguments: Record<string, readonly Record<"agree" | "disagree", string>[]> = {
  workweek: [
    {
      agree: "Kalau nak bagi orang betul-betul rehat, bagi sehari cuti lagi. Mesyuarat yang tak penting tu kita boleh potong.",
      disagree: "Cuti tiga hari memang sedap bunyinya. Tapi kalau kerja lima hari kena sumbat dalam empat hari, bila masa nak rehat?",
    },
    {
      agree: "Tak payah bagi semua orang cuti hari Jumaat. Gilirkan hari cuti, pelanggan tetap boleh cari kita lima hari.",
      disagree: "Nak gilirkan syif tu senang cakap. Kalau dalam satu pasukan cuma seorang tahu buat kerja tu, siapa nak ganti dia?",
    },
    {
      agree: "Kalau kerja dah siap, buat apa nak kira berapa lama orang duduk depan skrin? Kerja yang memang perlukan orang setiap hari boleh dapat pengecualian.",
      disagree: "Kerja pejabat bolehlah kira ikut hasil. Kalau kedai kena buka macam biasa, siapa nak bayar orang untuk isi syif yang kosong?",
    },
  ],
  phones: [
    {
      agree: "Satu telefon berbunyi pun boleh buat budak sebelah hilang fokus. Simpan je telefon sampai kelas habis.",
      disagree: "Kalau masalahnya notifikasi, suruh letak telefon dalam mod senyap. Buat apa nak larang terus kalau cikgu pun boleh guna telefon untuk aktiviti kelas?",
    },
    {
      agree: "Kalau memang perlu telefon untuk terjemah, cikgu boleh bagi guna masa tu je. Tak payah bagi semua orang pegang telefon sepanjang kelas.",
      disagree: "Bayangkan kena cerita depan kelas kenapa kau perlukan alat bantu, baru boleh pakai telefon. Lagi senang kalau cikgu tentukan bila semua orang boleh guna.",
    },
    {
      agree: "Kalau ada kecemasan, keluarga boleh telefon pejabat sekolah. Cikgu pun boleh pulangkan telefon bila murid perlu hubungi keluarga.",
      disagree: "Kalau ramai orang telefon pejabat masa kecemasan, kau nak murid tunggu giliran? Baik bagi mereka simpan telefon dalam mod senyap.",
    },
  ],
  feeds: [
    {
      agree: "Aku nak nampak apa yang akaun aku ikut baru kongsi. Kalau nak tengok cadangan, boleh tukar paparan.",
      disagree: "Kalau ikut masa je, akaun yang paling rajin muat naik boleh penuhkan skrin kau. Benda yang kau memang nak tengok pula tenggelam.",
    },
    {
      agree: "Nak cari akaun baru? Letak cadangan dalam tab lain supaya paparan utama senang nak baca.",
      disagree: "Kalau semua cadangan disorok dalam tab lain, siapa nak buka tab tu? Sekali-sekala tunjuk akaun baru dalam paparan utama pun berguna.",
    },
    {
      agree: "Kalau tengah ikut berita yang baru berlaku, aku nak tengok kemas kini ikut masa. Buat apa nak baca reaksi semalam dulu kalau pembetulan dah keluar?",
      disagree: "Yang terbaru belum tentu yang paling berguna. Kalau siaran baru masuk bertalu-talu, ringkasan penting pun boleh hilang dari paparan.",
    },
  ],
};

export function localizedMotions(language: Language): Motion[] {
  if (language === "en") return motions;
  return motions.map(({ id }) => toMotion(id, localized[language][id]));
}
