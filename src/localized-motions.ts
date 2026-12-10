import type { Motion } from "./game.ts";
import { motions } from "./motions.ts";
import type { Language } from "./opponent.ts";

type LocalMotion = [category: string, title: string, ...angles: [keywords: string, agree: string, disagree: string][]];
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
  return motions.map(({ id }) => {
    const [category, title, ...angles] = localized[language][id];
    return { id, category, title, angles: angles.map(([keywords, agree, disagree]) =>
      ({ keywords: keywords.split(" "), argument: { agree, disagree } })) };
  });
}
