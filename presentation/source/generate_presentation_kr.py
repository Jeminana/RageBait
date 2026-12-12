"""Build the Korean edition with the shared RageBait theme and repository data."""

import re

from pptx.enum.shapes import MSO_SHAPE

from generate_presentation import flow, prepare_assets, read_report, section
from playtest import playtest_evidence, playtest_priorities
from layout import BASE, BG, BLUE, DEEP, GOLD, LINE, MUTED, PANEL, PURPLE, RED, TEAL, TEXT, Deck

FILENAME = "RageBait_Final_Presentation_KR"
MAIN_COUNT = 18
ARENA = (425, 88, 1495, 937)
SETUP = (421, 42, 1502, 1080)
RUBRIC = ["논리성", "반론 능력", "관련성", "일관성", "근거의 적절성"]


def captured(d, name, fallback, x, y, w, h, crop):
    if not (BASE / "assets/screenshots" / f"{name}.png").is_file():
        name = fallback
    d.screenshot(name, x, y, w, h, crop)


def product(d):
    d.slide("RageBait: 논쟁이 게임이 되다", foot="자연어 처리 기말 프로젝트  •  한양대학교 ERICA")
    d.rect(69, 72, 1462, 645, DEEP, LINE)
    d.rect(70, 72, 1460, 6, RED)
    d.portrait("player", 88, 139, 413, 518)
    d.portrait("debater", 1099, 139, 413, 518)
    d.rect(458, 169, 684, 442, BG, LINE)
    d.text(474, 198, 652, "자연어 처리 기반 경쟁형 토론 게임", 25, RED, True, "center")
    d.text(477, 249, 646, "RageBait:", 113, TEXT, True, "center")
    d.text(484, 397, 632, "논쟁이 게임이 되다", 56, TEXT, True, "center")
    d.line(545, 493, 1055, 493, RED, 3)
    d.text(485, 524, 630, "Where Arguments Become Gameplay.", 27, TEXT, True, "center")
    d.text(96, 668, 371, "플레이어  /  찬성", 21, BLUE, True)
    d.text(1133, 668, 371, "토론가  /  반대", 21, RED, True, "right")
    d.text(70, 756, 1460, "Najmi  •  한양대학교 ERICA  •  [학과]", 28)

    d.slide("개발 배경 및 목적", "프로젝트 동기", "왜 논쟁을 게임으로 만들었을까?")
    for y, title, body, ink in [
        (244, "소셜 미디어", "자유로운 의견 교환과 사람 간의 대화", BLUE),
        (445, "범용 AI 챗봇", "쉽게 시작할 수 있는 대화와 요청 기반 토론", PURPLE),
    ]:
        d.rect(70, y, 561, 153, PANEL, LINE)
        section(d, 96, y + 20, 511, title, body, ink)
        d.line(631, y + 76, 717, y + 76, ink, 3)
    d.line(717, 320, 717, 521, MUTED, 3)
    d.line(717, 420, 801, 420, RED, 3, True)
    d.rect(801, 244, 729, 354, "2C1D27", RED)
    d.text(842, 269, 648, "RageBait", 68, TEXT, True)
    d.text(842, 373, 648, "토론 + 경쟁 게임", 38, RED, True)
    d.text(842, 459, 644, "정해진 규칙에서 주장을 주고받고,\n점수로 승부를 가립니다.", 30)
    d.rect(70, 656, 1460, 124, DEEP)
    d.text(94, 672, 1400, "목표는 누구나 쉽게 시작할 수 있는 경쟁형 토론입니다.", 31, TEXT, True)
    d.text(94, 728, 1400, "플레이하며 논증을 연습할 수 있습니다. 학습 향상 효과는 검증이 필요합니다.", 23, MUTED)

    d.slide("게임 소개 및 이용 시나리오", "게임 진행", foot="현재 공개 버전  •  실제 시연 모드 화면")
    flow(d, ["주제 선택", "입장 선택", "AI 상대 선택", "5라운드 토론", "총점 계산", "승자 결정"], 70, 190, 1460,
         [TEXT, TEXT, TEXT, RED, TEAL, GOLD])
    captured(d, "15-ko-setup", "02-topic-position", 70, 284, 523, 482, SETUP)
    captured(d, "17-ko-results", "07-results", 613, 284, 478, 482, (430, 94, 1495, 1059))
    d.text(71, 778, 520, "설정  /  주제·입장·상대 선택", 20, MUTED)
    d.text(615, 778, 478, "결과  /  승자와 라운드별 평가", 20, MUTED)
    for i, (label, title) in enumerate([
        ("일상 · 직접 입력", "피자에 파인애플"), ("사회 · 기본 주제", "주 4일 근무제"), ("학술 · 직접 입력", "교육에서의 AI 활용")
    ]):
        y = 287 + i * 131
        d.line(1121, y, 1530, y)
        d.text(1122, y + 15, 401, label, 19, RED, True)
        d.text(1122, y + 50, 401, title, 33, TEXT, True)
    d.text(1122, 705, 401, "한국어 · 영어 · 말레이어", 24, TEXT, True)
    d.text(1122, 750, 401, "직접 입력은 로컬 모델 모드에서 지원", 19, MUTED)

    d.slide("AI 상대 유형", "상대 유형별 정책", foot="구현 근거  •  src/debate-modes.ts  •  정책 준수는 별도 실험 대상")
    for i, (asset, title, body, ink) in enumerate([
        ("keyboard-warrior", "키보드 워리어", "도발적이고 비꼬는 말투\n사실 근거는 선택 사항\n때때로 의도적인 논리적 오류 허용", RED),
        ("debater", "토론가", "상대의 주장과 전제를 반박\n근거 사용 권장\n논리적 오류 지양", PURPLE),
        ("scholar", "학자", "차분하고 근거를 중시\n주요 사실 주장에 출처 요구\n논리적 오류 지양", TEAL),
    ]):
        x = 70 + i * 493
        d.rect(x, 203, 473, 595, DEEP, LINE)
        d.portrait(asset, x + 12, 215, 449, 331)
        d.rect(x, 545, 473, 5, ink)
        d.text(x + 23, 568, 428, title, 40, ink, True)
        d.text(x + 23, 641, 427, body, 25, TEXT)

    d.slide("게임 시연", "제품 시연  /  2분 30초", foot="한국어 시연 모드 화면  •  응답과 점수는 사전 설정  •  오프라인 화면은 부록 참조")
    d.text(69, 247, 491, "주장을 보내면\nAI가 반론합니다", 53, TEXT, True)
    d.line(70, 426, 535, 426, RED, 3)
    for i, (word, ink) in enumerate([("주장 제출", BLUE), ("상대의 반론", PURPLE), ("라운드 평가", TEAL)]):
        d.text(72, 463 + i * 83, 494, word, 35, ink, True)
        if i < 2:
            d.line(95, 515 + i * 83, 95, 538 + i * 83, MUTED, 2, True)
    captured(d, "16-ko-exchange", "12-korean", 584, 209, 946, 591, (425, 96, 1495, 769))


def technology(d):
    d.slide("시스템 전체 구조", "자연어 처리 흐름", "반론 생성과 심판 평가는 별도 경로로 실행됩니다.",
            foot="구현 근거  •  src/opponent.ts  ·  src/model-judge.ts  ·  src/game.ts")
    d.node(70, 269, 319, 96, "사용자 발언", "현재 주장")
    d.node(70, 412, 319, 96, "토론 문맥", "주제·입장·이전 발언")
    d.node(70, 556, 319, 96, "정책과 출처", "상대 유형·자료 검색")
    d.node(464, 256, 349, 100, "① 논증 분석", "규칙 적용 및 선택적 대체 처리", BLUE)
    d.node(464, 412, 349, 100, "② 반론 생성", "Qwen3 상대 모델", PURPLE)
    d.node(902, 412, 310, 100, "반론 검증", "형식·입장·인용 확인", PURPLE)
    d.node(902, 548, 310, 96, "토론 내용", "양쪽 발언과 토론 문맥")
    d.node(464, 692, 349, 104, "③ 자동 논증 평가", "별도로 실행하는 Qwen3 심판", TEAL)
    d.node(902, 692, 310, 104, "평가 검증", "형식·점수·원문 인용 확인", TEAL)
    d.node(1278, 692, 251, 104, "게임 엔진", "총점 계산과 승패", GOLD)
    for x1, y1, x2, y2, ink, arrow in [
        (389, 314, 464, 314, BLUE, True), (639, 356, 639, 412, BLUE, True),
        (389, 451, 464, 451, PURPLE, True), (389, 604, 427, 604, PURPLE, False),
        (427, 604, 427, 484, PURPLE, False), (427, 484, 464, 484, PURPLE, True),
        (813, 461, 902, 461, PURPLE, True), (1059, 512, 1059, 548, PURPLE, True),
        (902, 598, 639, 598, TEAL, False), (639, 598, 639, 692, TEAL, True),
        (813, 740, 902, 740, TEAL, True), (1212, 740, 1278, 740, GOLD, True),
    ]:
        d.line(x1, y1, x2, y2, ink, 2, arrow)
    d.text(656, 375, 239, "하이브리드만 사용", 17, BLUE, True)
    d.text(1237, 549, 291, "심판은 평가용 출처를\n별도로 구성합니다.", 21, MUTED)

    d.slide("사용 모델 및 자연어 처리 기법", "모델과 프로젝트 구현", accent=BLUE,
            foot="구현 근거  •  로컬 모델 가이드  ·  demo-build.json  ·  server/opponent.mjs")
    d.rect(70, 194, 710, 579, DEEP, LINE)
    d.rect(70, 194, 710, 5, PURPLE)
    d.text(96, 218, 657, "사전 학습 언어 모델 (Pretrained Language Model)", 26, PURPLE, True)
    d.text(96, 273, 657, "Qwen3-4B", 76, TEXT, True)
    d.text(96, 389, 657, "약 40억 개의 파라미터", 34, TEXT, True)
    d.text(96, 458, 657, "로컬 실행  •  양자화 (Q4_K_M)\n한국어·영어·말레이어 처리\n반론 생성과 자동 논증 평가", 27, MUTED)
    d.text(96, 610, 657, "양자화로 모델 메모리 사용량을 줄였습니다.", 22, GOLD)
    d.rect(814, 194, 715, 579, PANEL, LINE)
    d.text(841, 221, 662, "RageBait에서 구현한 기능", 35, BLUE, True)
    for i, (name, body) in enumerate([
        ("규칙 기반 논증 분석", "언어 패턴, 원문 구간 추출, 단어 유사도"),
        ("문맥·검색 결과 연결", "토론 기록과 선택된 출처를 모델에 제공"),
        ("응답 검증과 대체 처리", "형식과 인용을 확인하고, 필요 시 모델로 추출을 보완"),
    ]):
        y = 315 + i * 131
        d.line(840, y - 9, 1502, y - 9, LINE)
        section(d, 841, y + 4, 644, name, body, BLUE)
    d.text(76, 796, 1446, "기존 사전 학습 모델에 자체 구현 기능을 결합했습니다. 별도의 모델 미세 조정은 향후 과제입니다.", 22, MUTED)

    d.slide("핵심 기능 ① 논증 분석", "분석  /  사용자가 무엇을 왜 주장하는지 파악", accent=BLUE,
            foot="구현 근거  •  src/analysis/rules.ts  ·  한국어 구간 추출 예시  ·  분석 평가 E1–E4")
    d.rect(70, 199, 740, 414, PANEL, LINE)
    d.text(94, 216, 690, "논증 구조 분석 (Argument Mining)  /  E4", 29, BLUE, True)
    d.rect(94, 290, 689, 95, DEEP)
    d.text(111, 296, 654, "주장", 20, BLUE, True)
    d.text(111, 331, 654, "대학교 출석은 자율적으로 해야 합니다", 29, BLUE, True)
    d.rect(94, 403, 689, 95, DEEP)
    d.text(111, 409, 654, "이유", 20, GOLD, True)
    d.text(111, 444, 654, "학생마다 학습 방식이 다르기 때문입니다.", 29, GOLD, True)
    d.text(96, 528, 688, "언어 패턴으로 원문 구간을 추출합니다.\n이 예시의 별도 근거 구간은 비어 있습니다.", 22, MUTED)
    for i, (title, body) in enumerate([
        ("E1  논리적 오류 탐지 (Fallacy Detection)", "영어 패턴으로 후보 표시 → 별도 심판이 문맥에서 판단"),
        ("E3  관련성 분석 (Relevance Detection)", "주제·직전 상대 발언과 겹치는 단어를 각각 비교"),
        ("E2  일관성 분석 (Consistency Detection)", "같은 화자의 이전 주장 중 유사한 구간을 비교"),
        ("주장 유형 분류 (Claim Classification)", "사실적·주관적·가정적·복합적 주장 구분"),
    ]):
        y = 213 + i * 100
        d.line(842, y, 1530, y)
        d.text(843, y + 10, 682, title, 24, BLUE, True)
        d.text(843, y + 48, 682, body, 22, TEXT)
    flow(d, ["사용자 발언", "규칙 기반 처리", "구조화된 분석 결과"], 70, 658, 1460, [TEXT, BLUE, BLUE])
    d.text(72, 756, 1456, "추출 규칙은 한국어·영어·말레이어 지원  •  다른 규칙은 영어 기준  •  설정에 따라 로컬 모델이 추출을 보완", 22, MUTED)

    d.slide("핵심 기능 ② 반론 생성", "반론 생성 (Counterargument Generation)", accent=PURPLE,
            foot="구현 근거  •  src/opponent.ts  ·  src/retrieval.ts  •  비교 E5–E7/H2, 검색 E8/H4")
    d.rect(70, 191, 1460, 64, DEEP, LINE)
    d.text(85, 207, 1430, "공통 입력  /  사용자 주장 + 토론 문맥 + 상대 정책", 28, TEXT, True, "center")
    for i, (title, body, ink) in enumerate([
        ("언어 모델 단독 (LLM-only)", "Qwen3 → 반론", MUTED),
        ("하이브리드 (Hybrid)", "논증 분석 추가 → Qwen3 → 반론", PURPLE),
    ]):
        x = 70 + 742 * i
        d.line(x + 358, 255, x + 358, 287, ink, 2, True)
        d.rect(x, 287, 718, 145, PANEL, LINE)
        d.text(x + 18, 303, 682, title, 30, ink, True, "center")
        d.text(x + 20, 359, 678, body, 28, TEXT, True, "center")
    d.text(72, 447, 1455, "맞춤 비교 조건  •  같은 모델·입력·생성 설정  •  검색은 두 조건 모두 끔", 23, GOLD, True)
    d.text(72, 511, 1455, "검색 증강 생성 (RAG)  /  사실 근거가 필요한 발언", 29, TEAL, True)
    flow(d, ["사용자 주장", "선별 자료·위키백과 검색", "검색 결과 제공", "모델 응답·인용 검증"], 70, 559, 1460,
         [TEXT, TEAL, TEAL, PURPLE])
    d.rect(70, 666, 1460, 119, DEEP)
    d.text(94, 685, 1404, "예시  /  휴일을 나누어 쓰면 운영에 문제가 없습니다.", 25, TEXT)
    d.text(94, 734, 1404, "반론  /  바쁜 시간대에 동시에 쉬는 사람이 많으면 인력을 어떻게 확보할까요?", 25, PURPLE, True)

    d.slide("좋은 논증의 판단 기준", "평가 기준의 적용", "토론 주제  /  대학교 출석은 자율적으로 해야 한다", accent=TEAL)
    for i, (label, quote, reason, ink) in enumerate([
        ("약한 논증", "“출석을 의무로 해야 한다는 사람은 어리석습니다. 출석이 쓸모없다는 건 모두가 압니다.”", "인신공격  ·  이유 없는 일반화", RED),
        ("더 좋은 논증", "“학생마다 학습 방식이 다르므로 출석은 자율로 두고, 과제와 시험으로 학습을 확인할 수 있습니다.”", "분명한 주장  ·  이유  ·  대안", TEAL),
    ]):
        x = 70 + i * 742
        d.rect(x, 244, 718, 249, PANEL, LINE)
        d.text(x + 23, 261, 672, label, 31, ink, True)
        d.text(x + 23, 322, 672, quote, 29, TEXT, max_h=115)
        d.text(x + 23, 448, 672, reason, 22, ink, True)
    for i, name in enumerate(RUBRIC):
        x = 70 + 295 * i
        d.rect(x, 542, 280, 115, DEEP)
        d.rect(x, 542, 280, 4, TEAL)
        d.text(x + 7, 559, 266, name, 25, TEXT, True, "center")
        d.text(x + 7, 606, 266, "1–5점", 28, TEAL, True, "center")
    d.text(71, 692, 1452, "한쪽 주장당 최대 25점", 31, TEAL, True)
    d.text(71, 754, 1452, "사실은 확인 가능한 자료, 의견은 타당한 이유, 가정은 전제와 논리로 평가합니다.", 24, MUTED)

    d.slide("핵심 기능 ③ 자동 논증 평가", "자동 논증 평가 (Automated Argument Evaluation)", accent=TEAL,
            foot="구현 근거  •  src/model-judge.ts  ·  src/game.ts  •  사람 점수와의 비교 H1")
    flow(d, ["양쪽 발언", "AI 심판 평가", "응답 검증", "경기 규칙 적용", "점수·승패"], 70, 199, 1460,
         [TEXT, TEAL, TEAL, GOLD, GOLD])
    for i, (title, body, ink) in enumerate([
        ("심판의 언어적 판단", "양쪽을 독립 채점하고, 근거의 적절성과 오류·이의를 판단합니다.", TEAL),
        ("프로그램의 출력 검증", "구조화 형식 (JSON), 점수 범위, 원문과 출처 인용문을 확인합니다.", TEAL),
        ("게임 엔진의 규칙 적용", "기준별 점수 상한, 총점·동점을 처리합니다. H3 빌드는 체력 규칙도 적용합니다.", GOLD),
    ]):
        x = 70 + i * 493
        d.rect(x, 298, 473, 181, PANEL)
        section(d, x + 20, 318, 432, title, body, ink)
    d.rect(70, 520, 1460, 264, DEEP, LINE)
    d.text(95, 535, 1410, "이의 제기 예시  /  미끄러운 경사 오류 (Slippery Slope)", 24, TEAL, True)
    d.text(96, 587, 1400, "상대  “학생들이 수업을 한 번 빠지는 것을 허용하면, 결국 아무도 학교에 가지 않을 것입니다.”", 25)
    flow(d, ["수업 한 번 결석", "충분한 논리적 연결 없음", "극단적인 결과 예측"], 96, 638, 1404, [TEXT, GOLD, TEXT])
    d.text(96, 724, 1404, "이의 제기  “한 번의 결석을 허용한다고 모든 학생이 결석하는 것은 아닙니다.”", 24, TEAL, True)


def evaluation(d, analysis, candidates, modes):
    d.slide("평가 목적 및 대상", "무엇을 확인했는가", "분석의 정확성, 생성 결과의 품질, 그리고 실제 경기 경험을 구분했습니다.")
    for i, (label, title, question, body, ink) in enumerate([
        ("E1–E4", "분석 모듈", "정답과 얼마나 일치하는가?", "오류 유형, 일관성, 관련성, 논증 구조 추출을 비교합니다.", BLUE),
        ("E5–E8", "생성 시스템", "입력 조건을 바꾸면 무엇이 달라지는가?", "반론 생성 방식, 언어별 출력, 검색 및 응답 지연 시간을 봅니다.", PURPLE),
        ("H1–H4", "사용자·전문가", "AI 점수와 답변을 사람은 어떻게 보는가?", "심판 신뢰도, 응답 선호도, 플레이 경험과 근거를 평가합니다.", TEAL),
    ]):
        x = 70 + i * 493
        d.rect(x, 247, 473, 506, PANEL, LINE)
        d.rect(x, 247, 473, 5, ink)
        d.text(x + 26, 277, 421, label, 54, ink, True)
        d.text(x + 26, 379, 421, title, 34, TEXT, True)
        d.text(x + 26, 466, 421, question, 27, ink, True)
        d.text(x + 26, 612, 421, body, 24, MUTED)

    d.slide("평가 설계 및 지표", "비교 기준과 측정 방법",
            foot="구현 근거  •  nlp-metrics.mjs  ·  model-study.mjs  ·  human-metrics.mjs")
    d.table(70, 198, [198, 457, 458, 347], 103, [
        ("항목", "평가 대상과 목적", "방법과 비교 기준", "주요 지표"),
        ("E1–E3", "오류·일관성·관련성 분류 규칙 확인", "분리한 영어 합성 예시의 정답 라벨과 각 규칙의 예측 비교", "정확도, 정밀도, 재현율, F1 점수, 혼동 행렬"),
        ("E4", "주장·이유·근거 구간을 정확히 뽑는지 확인", "정답과 예측의 시작·끝 위치를 비교", "완전 일치율, 구간 정밀도·재현율·F1"),
        ("E5–E7", "하이브리드와 모델 단독 방식 비교", "동일한 모델·입력·설정에서 분석 정보만 변경. 검색은 둘 다 끔", "생성 성공, 언어별 출력, 평균 생성 시간"),
        ("E8", "검색이 제공하는 자료와 응답 비용 확인", "동일 하이브리드 조건에서 검색만 켜고 끔", "상위 5개 재현율, 인용 수, 평균 생성 시간"),
    ], 24, BLUE)
    d.text(72, 746, 1455, "정확도 (Accuracy) · 정밀도 (Precision) · 재현율 (Recall) · F1 점수 (F1-score)", 23, TEXT, True)
    d.text(72, 790, 1455, "혼동 행렬 (Confusion Matrix) · 완전 일치율 (Exact Match) · 응답 지연 시간 (Latency)", 22, MUTED)

    d.slide("정량적 평가 및 실험 결과", "예비 실험 결과",
            foot="결과 근거  •  nlp-fixture-test.json  ·  model-candidates-1-summary.json  ·  debate-modes.json")
    metrics = analysis["metrics"]
    keys = [("E1", "오류 탐지 정확도", "accuracy"), ("E2", "일관성 정확도", "accuracy"),
            ("E3", "관련성 정확도", "accuracy"), ("E4", "논증 추출 완전 일치율", "exactMatch")]
    d.text(70, 183, 689, "규칙 기반 모듈", 34, BLUE, True)
    d.text(70, 233, 689, "분리한 영어 합성 예시  /  항목당 2건", 22, MUTED)
    for i, (tag, title, metric) in enumerate(keys):
        y = 291 + 80 * i
        value = metrics[tag][metric]
        d.text(70, y, 370, f"{tag}  {title}", 24, TEXT, True)
        d.rect(389, y + 12, 234, 20, LINE)
        if value:
            d.rect(389, y + 12, round(234 * value), 20, BLUE)
        d.text(640, y, 116, f"{value:.0%}", 27, BLUE, True, "right")
    d.text(72, 650, 692, "관련 있는 두 발언을 모두 놓쳤습니다.", 25, GOLD, True)
    d.text(72, 707, 692, "E4 표본에는 정답 근거 구간이 없었습니다.\n두 예시는 구현을 확인하는 작은 예비 표본입니다.", 21, MUTED)
    d.rect(782, 179, 747, 616, DEEP)
    d.text(806, 195, 696, "로컬 Qwen3 비교", 34, PURPLE, True)
    h2, rag = candidates["E5_E7"], candidates["E8"]
    hybrid, baseline = (arm["meanGenerationMs"] / 1000 for arm in h2["arms"])
    off, on = (arm["meanGenerationMs"] / 1000 for arm in rag["arms"])
    accepted = "  /  ".join(f"{row['generatedArguments']}/{row['attempts']}" for row in modes["summary"].values())
    for i, (title, value, note, ink) in enumerate([
        ("하이브리드 vs 모델 단독  ·  검색 끔", f"평균 생성  {hybrid:.2f}초  /  {baseline:.2f}초", f"{h2['completePairs']}/{h2['inputs']}쌍 생성  ·  품질에 대한 사람 평가는 미수집", PURPLE),
        ("검색 켬 vs 끔  ·  하이브리드", f"평균 생성  {on:.2f}초  /  {off:.2f}초", f"{rag['completePairs']}/{rag['inputs']}쌍  ·  검색 켬에서 인용 링크 {rag['returnedCitations']}개", TEAL),
        ("상대 유형별 검증 통과  ·  유형당 영어 입력 4건", accepted, "키보드 워리어 / 토론가 / 학자  ·  근거 검증에서 7건 탈락", GOLD),
    ]):
        y = 258 + i * 169
        d.line(806, y, 1503, y)
        d.text(807, y + 15, 691, title, 23, TEXT, True)
        d.text(807, y + 58, 691, value, 34, ink, True)
        d.text(807, y + 111, 691, note, 20, MUTED)

    d.slide("사용자 및 전문가 평가", "사람 참여 연구", "H1–H3 결과 미수집  •  H4 보류",
            foot="연구 계획 근거  •  docs/HUMAN_EVALUATION.md  ·  H1–H4 설문")
    cards = [
        ("H1  AI 심판 신뢰도", "30쌍 · 쌍당 평가자 3–5명", "사람과 AI의 점수 비교\n평균 절대 오차, 순위 상관계수, 승자 일치율", "사람 점수 →", "AI 점수 ↑", BLUE),
        ("H2  반론 품질", "30쌍 · 15–20명 · 1인당 약 6쌍", "조건을 가린 뒤 두 응답을 비교\n응답 선호도 및 항목별 점수", "하이브리드 / 모델 단독 / 동률", "선호 응답 수 ↑", PURPLE),
        ("H3  게임 경험", "15–20명 · 평가용 경기 1판", "경기 전후 설문\n재미, 도전감, 공정성, 만족도, 재플레이 의향", "경험 설문 문항 →", "평가 점수 ↑", TEAL),
        ("H4  검색 신뢰도", "기존 계획 30개 입력 · 평가자 3–5명", "검색 켬·끔 비교\n사실 정확성 및 인용 근거의 적절성", "검색 켬 / 검색 끔", "인용 적절성 ↑", MUTED),
    ]
    for i, (title, sample, body, x_label, y_label, ink) in enumerate(cards):
        x = 70 + (i % 2) * 740
        y = 236 + (i // 2) * 279
        d.rect(x, y, 720, 253, PANEL, LINE)
        d.text(x + 21, y + 14, 675, title, 30, ink, True)
        d.text(x + 21, y + 64, 675, sample, 21, TEXT, True)
        d.text(x + 22, y + 113, 347, body, 21, MUTED)
        gx, gy = x + 387, y + 106
        d.rect(gx, gy, 310, 125, DEEP)
        d.text(gx + 12, gy + 6, 282, y_label, 15, MUTED)
        d.line(gx + 16, gy + 32, gx + 16, gy + 85, LINE)
        d.line(gx + 16, gy + 85, gx + 294, gy + 85, LINE)
        d.text(gx + 24, gy + 43, 262, "보류" if i == 3 else "결과 대기", 20, ink, True, "center")
        d.text(gx + 15, gy + 94, 280, x_label, 14, MUTED, align="center")


def closing(d):
    d.slide("기존 서비스와의 비교", "사용자 경험 비교")
    d.table(70, 185, [286, 367, 404, 403], 70, [
        ("비교 항목", "소셜 미디어", "범용 챗봇 (예: ChatGPT)", "RageBait"),
        ("주된 목적", "사람 간의 대화와 교류", "대화와 여러 작업 지원", "경쟁형 토론 게임"),
        ("AI 토론 상대", "서비스나 커뮤니티별로 다름", "요청하면 역할 수행 가능", "게임 시작 시 자동 배정"),
        ("라운드와 시간", "참여자가 직접 정할 수 있음", "요청한 형식에 맞춰 진행", "시간 제한과 5라운드"),
        ("상대 유형", "참여자에 따라 다름", "요청에서 성격 지정 가능", "세 가지 유형 제공"),
        ("논증 평가", "참여자의 의견과 반응", "평가 기준을 제시할 수 있음", "다섯 기준으로 양쪽 채점"),
        ("논리적 오류 이의", "자유롭게 지적", "이의 평가를 요청할 수 있음", "원문·이의 검증과 결과 표시"),
        ("승리 조건", "토론 방식에 따라 다름", "요청에서 규칙 지정 가능", "점수 합산과 동점 규칙"),
    ], size=21)
    d.text(70, 786, 1456, "대화는 플레이 방식이고, 경쟁은 게임의 목적입니다.", 32, TEXT, True)

    playtest_priorities(d)

    d.slide("결론", "핵심 기여")
    d.portrait("player", 72, 192, 478, 591)
    d.rect(560, 195, 970, 608, DEEP, LINE)
    d.rect(560, 195, 970, 5, RED)
    d.text(590, 217, 909, "RageBait", 71, TEXT, True)
    d.text(593, 315, 905, "Where Arguments Become Gameplay.", 34, RED, True)
    for i, (verb, body, ink) in enumerate([
        ("이해한다", "구조화된 논증 분석", BLUE), ("반박한다", "문맥을 반영한 반론 생성", PURPLE),
        ("평가한다", "자동 논증 평가와 게임 점수", TEAL),
    ]):
        y = 404 + i * 81
        d.line(592, y, 1497, y)
        d.text(595, y + 15, 250, verb, 30, ink, True)
        d.text(849, y + 18, 644, body, 26, TEXT)
    d.text(595, 681, 901, "감사합니다  /  질문 받겠습니다", 35, TEXT, True)
    d.text(595, 748, 895, "사람 참여 평가 결과는 수집 후 반영합니다.", 21, MUTED)


def future_slide(d):
    d.slide("장기 개발 방향", "개발 우선순위  /  자연어 처리", accent=BLUE,
            foot="우측 화면은 향후 UI 구상이며 현재 게임 화면과 구별됩니다.")
    d.rect(70, 190, 856, 612, PANEL, LINE)
    d.rect(70, 190, 856, 5, BLUE)
    d.text(95, 209, 803, "자연어 처리 개선", 42, BLUE, True)
    for i, (title, body) in enumerate([
        ("의미 중심 분석", "같은 뜻의 다른 표현을 찾고, 관련성·일관성과 오류 분류를 개선"),
        ("다국어 학습 자료", "주석 자료를 늘려 논증 추출 모델을 미세 조정"),
        ("사람 평가로 보정", "AI 심판 점수와 자연스러운 문맥 기반 반론을 개선"),
        ("근거와 응답 속도", "인용 근거의 적절성을 높이고 로컬 모델 지연 시간 단축"),
    ]):
        y = 284 + i * 120
        d.line(94, y, 901, y)
        section(d, 94, y + 10, 807, title, body, BLUE)
    d.rect(951, 190, 579, 262, DEEP, LINE)
    d.text(976, 208, 529, "전략 기능 구상", 30, GOLD, True)
    for i, name in enumerate(["논증 힌트", "결정타", "오류 탐지", "근거 검색"]):
        x, y = 977 + (i % 2) * 257, 271 + (i // 2) * 62
        d.rect(x, y, 38, 38, PANEL, GOLD, rounded=True)
        if i == 2:
            d.rect(x + 10, y + 10, 18, 18, PANEL, GOLD, kind=MSO_SHAPE.OVAL)
        else:
            d.text(x, y + 2, 38, ["?", "↑", "", "+"][i], 23, GOLD, True, "center")
        d.text(x + 49, y + 5, 202, name, 22, TEXT, True)
    d.text(977, 406, 530, "향상된 논증 분석과 검색을 활용할 수 있습니다.", 19, MUTED)
    d.rect(951, 476, 579, 326, DEEP, LINE)
    d.text(976, 493, 529, "향후 UI 구상  /  미구현", 26, GOLD, True)
    d.rect(976, 545, 530, 143, "322437")
    d.portrait("player", 984, 549, 138, 133)
    d.portrait("keyboard-warrior", 1360, 548, 136, 133)
    d.rect(1132, 590, 218, 48, "632B35", RED, rounded=True)
    d.text(1141, 598, 200, "이의 있습니다!", 23, TEXT, True, "center")
    d.text(975, 709, 531, "움직이는 아바타·표정·상대별 반응\n카메라 연출·이의 제기 효과·소리", 20, MUTED)


def appendix(d, analysis, candidates, modes):
    d.slide("상세 시스템 구조", "부록  /  구현", accent=BLUE,
            foot="구현 근거  •  src/main.tsx  ·  src/timed-turn.ts  ·  src/game.ts  ·  server/opponent.mjs")
    for i, (title, steps, ink) in enumerate([
        ("반론 생성 경로", ["주제·발언 기록", "정책·출처 접근", "분석 정보 추가", "상대 모델 실행", "반론 검증"], PURPLE),
        ("심판 경로", ["양쪽 발언", "심판용 출처 구성", "심판 모델 실행", "응답·인용 검증", "게임 규칙 적용"], TEAL),
        ("현재 공개 경기", ["찬성 선발언", "시간 제한·질문", "라운드 채점", "다섯 라운드 합산", "승패·동점 판단"], GOLD),
    ]):
        y = 210 + i * 191
        d.text(71, y, 1455, title, 32, ink, True)
        flow(d, steps, 71, y + 62, 1457, [ink] * 5)
    d.text(72, 789, 1456, "분석 정보는 하이브리드 반론 경로에 추가합니다. 심판은 양쪽 발언과 이용 가능한 출처를 봅니다.", 22, MUTED)

    d.slide("논리적 오류와 관련성 예시", "부록  /  E1·E3", accent=BLUE,
            foot="설명용 한국어 예시  •  현재 E1·E3 규칙 평가 표본은 영어")
    d.rect(70, 193, 1460, 259, PANEL, LINE)
    d.text(95, 209, 1404, "E1  논리적 오류 탐지 (Fallacy Detection)", 32, BLUE, True)
    d.text(95, 275, 1403, "“학생들이 수업을 한 번 빠지는 것을 허용하면, 결국 아무도 학교에 가지 않을 것입니다.”", 25)
    flow(d, ["수업 한 번 결석", "논리적 연결 부족", "아무도 학교에 가지 않음"], 96, 345, 1403, [TEXT, GOLD, TEXT])
    d.rect(70, 481, 1460, 316, DEEP, LINE)
    d.text(95, 497, 1404, "E3  관련성 분석 (Relevance Detection)", 32, BLUE, True)
    d.text(95, 562, 1404, "주제  /  주 4일 근무제를 도입해야 한다.", 29, TEXT, True)
    d.text(96, 633, 1404, "관련 발언  “주 4일 근무제는 직원의 생산성을 높일 수 있습니다.”", 27, TEAL)
    d.text(96, 706, 1404, "무관한 발언  “저는 피자를 좋아합니다.”", 27, RED)

    d.slide("일관성 분석과 주장 유형 예시", "부록  /  E2·주장 유형", accent=BLUE,
            foot="설명용 한국어 예시  •  주장 유형 분류는 이 실험에서 별도 점수를 측정하지 않았습니다.")
    d.rect(70, 193, 1460, 251, PANEL, LINE)
    d.text(95, 207, 1404, "E2  일관성 분석 (Consistency Detection)", 31, BLUE, True)
    d.text(96, 267, 1404, "1라운드  “대학교 출석은 반드시 의무화해야 합니다.”", 26)
    d.text(96, 314, 1404, "3라운드  “대학교 출석은 절대 의무화하면 안 됩니다.”", 26, GOLD)
    d.text(96, 370, 1404, "이유나 조건 설명 없이 입장이 바뀌었습니다. 조건이 달라진 경우는 별도로 살펴봅니다.", 21, MUTED)
    d.table(70, 478, [390, 701, 369], 63, [
        ("주장 유형", "설명용 예문", "살펴볼 근거"),
        ("사실적 (Factual)", "“이 시험은 90분 동안 진행됐다.”", "시험 공지 등 확인 자료"),
        ("주관적 (Subjective)", "“저는 발표 시험이 더 좋습니다.”", "선호 이유나 구체적인 사례"),
        ("가정적 (Hypothetical)", "“시간을 더 주면 답안을 다시 확인할 수 있습니다.”", "가정과 인과관계"),
        ("복합적 (Mixed)", "“시험이 90분이므로 저는 시간이 짧다고 느낍니다.”", "사실 부분과 의견을 구분"),
    ], size=21, accent=BLUE)
    d.text(71, 810, 1455, "분류 단서  /  영어 문장의 수치·출처·선호 표현·가정 표현", 20, BLUE)

    d.slide("자동 논증 평가 기준", "부록  /  H1 평가표", accent=TEAL,
            foot="평가 기준  •  evaluation/questionnaires/H1.md  ·  src/model-judge.ts")
    d.table(70, 197, [494, 966], 88, [
        ("기준  /  항목당 1–5점", "평가할 내용"),
        ("논리성 (Logic)", "결론이 제시한 이유에서 자연스럽게 이어지는가?"),
        ("반론 능력 (Counterargument)", "상대의 가장 중요한 관련 주장을 다루는가?"),
        ("관련성 (Relevance)", "현재 토론 주제에 기여하는가?"),
        ("일관성 (Consistency)", "입장과 이전 주장에 부합하는가?"),
        ("근거의 적절성 (Support)", "주장 유형에 맞는 이유나 증거를 제공하는가?"),
    ], size=24, accent=TEAL)
    d.text(71, 755, 1455, "점수 예시  /  1점 매우 부족 · 3점 보통 · 5점 매우 우수  /  상대 발언이 없는 첫 주장에는 H1 반론 점수 3점", 21, MUTED)

    d.slide("분석 실험 E1–E4 상세 결과", "부록  /  규칙 기반 예비 검증", accent=BLUE,
            foot="결과 근거  •  nlp-fixture-test.json  •  rules-0.2  •  대체 모델 미사용")
    metrics = analysis["metrics"]
    d.table(70, 198, [207, 110, 219, 433], 86, [
        ("실험", "표본", "주요 지표", "관찰 내용"),
        ("E1 오류", "2건", f"{metrics['E1']['accuracy']:.0%} 정확도", "오류 없음 1건, 미끄러운 경사 1건 일치"),
        ("E2 일관성", "2건", f"{metrics['E2']['accuracy']:.0%} 정확도", "일관 1건을 중립으로 분류, 중립 1건 일치"),
        ("E3 관련성", "2건", f"{metrics['E3']['accuracy']:.0%} 정확도", "관련 있는 2건을 모두 무관으로 분류"),
        ("E4 구간 추출", "2건", f"{metrics['E4']['exactMatch']:.0%} 완전 일치율", "주장·이유 구간 일치, 증거 구간 표본 없음"),
    ], size=20, accent=BLUE)
    d.text(1060, 204, 467, "정확도 (E1–E3), 완전 일치율 (E4)", 21, BLUE, True)
    d.percent_chart(1057, 255, 470, 375, ["E1", "E2", "E3", "E4"],
                    [metrics[key]["accuracy"] for key in ("E1", "E2", "E3")] + [metrics["E4"]["exactMatch"]])
    macro = "  ·  ".join(f"{key} {metrics[key]['macroF1']:.2f}" for key in ("E1", "E2", "E3"))
    d.text(71, 681, 1456, f"관측 라벨의 매크로 F1  /  {macro}", 25, BLUE, True)
    d.text(71, 741, 1456, f"E4 전체 추출 구간 F1은 {metrics['E4']['spans']['f1']:.2f}입니다. 근거 구간은 표본과 예측이 모두 비어 있어 별도 F1이 없습니다.", 22, MUTED)

    d.slide("반론 생성과 응답 지연 시간", "부록  /  시스템 비교", accent=PURPLE,
            foot="결과 근거  •  model-candidates-1-summary.json  ·  debate-modes.json")
    rows = [("실험", "비교 조건", "완료 표본", "평균 생성 시간")]
    for name, conditions, record in [
        ("E5–E7", "하이브리드 / 모델 단독", candidates["E5_E7"]),
        ("E8", "하이브리드 검색 끔 / 켬", candidates["E8"]),
    ]:
        times = " / ".join(f"{arm['meanGenerationMs'] / 1000:.2f}초" for arm in record["arms"])
        rows.append((name, conditions, f"{record['completePairs']}/{record['inputs']}쌍", times))
    d.table(70, 188, [252, 555, 251, 402], 65, rows, size=23, accent=PURPLE)
    d.text(71, 413, 1455, "상대 유형 실험  /  영어 입력 4개씩, 같은 주제·모델·하이브리드 조건", 26, TEXT, True)
    rows = [("상대 유형", "검증 통과", "시도 평균 지연", "통과 응답의 AI 평균 / 25")]
    for name, record in zip(["키보드 워리어", "토론가", "학자"], modes["summary"].values(), strict=True):
        score = record["judgeMeanQualityOutOf25"]
        rows.append((name, f"{record['generatedArguments']}/{record['attempts']}",
                     f"{record['meanResponseLatencyMs'] / 1000:.2f}초",
                     "산출 불가" if score is None else f"{score:.2f}점 (n={record['judgedArguments']})"))
    d.table(70, 473, [326, 268, 347, 519], 65, rows, size=23, accent=PURPLE)
    d.text(71, 763, 1455, "생성 후보는 10개 시나리오의 3개 언어 버전입니다. 유형별 시도 시간은 생성 시간과 측정 범위가 다릅니다.", 21, MUTED)

    d.slide("검색과 인용 검증", "부록  /  E8·H4", accent=TEAL,
            foot="구현 근거  •  src/retrieval.ts  ·  src/opponent.ts  •  결과 근거  ·  model-candidates-1-summary.json")
    flow(d, ["상대 정책", "주제별 선별 자료", "조건부 위키백과 검색", "주장·발췌문 확인", "인용 표시"], 70, 206, 1460, [TEAL] * 5)
    section(d, 72, 322, 707, "자료 검색", "주제별 검색어를 사용합니다. 위키백과 조회가 실패해도 선별 자료가 있으면 유지합니다.", TEAL)
    section(d, 810, 322, 716, "인용 검증", "출처 ID, 발언의 주장 구간, 출처의 발췌문을 확인합니다. 검증 실패 시 재작성하거나 응답을 제외합니다.", TEAL)
    d.rect(70, 506, 1460, 285, DEEP, LINE)
    result = candidates["retrieval"]
    d.text(95, 526, 1405, "저장된 검색 비교 결과", 34, TEAL, True)
    d.text(95, 599, 1405, f"상위 5개 재현율 (Recall@5) {result['recallAt5']:.0%}  ·  검색 켬 {result['recallCases']}건  ·  인용 링크 {candidates['E8']['returnedCitations']}개", 30, TEXT, True)
    d.text(95, 678, 1405, "재현율은 미리 선정한 참고 자료를 찾았는지 측정합니다. 사실 정확성과 인용 적절성의 사람 평가는 보류했습니다.", 23, MUTED)

    d.slide("사용자·전문가 평가 절차", "부록  /  H1–H4", accent=TEAL,
            foot="연구 계획 근거  •  docs/HUMAN_EVALUATION.md  ·  docs/STUDY_RUN.md")
    d.table(70, 198, [116, 379, 505, 460], 110, [
        ("연구", "계획 표본", "절차와 비교 기준", "보고 지표"),
        ("H1", "30쌍 · 쌍당 평가자 3–5명", "같은 논증의 사람 점수와 AI 점수를 비교. 채점 중 AI 점수 비공개", "평균 절대 오차 (MAE), 순위 상관계수 (Correlation), 승자 일치율"),
        ("H2", "30쌍 · 15–20명 · 1인당 약 6쌍", "생성 조건을 가리고 A/B 응답에 각각 점수를 준 후 선호 선택", "응답 선호도 (Response Preference), 쌍별 점수 차이"),
        ("H3", "15–20명 · 평가용 경기 1판", "이전 체력 방식에서 경기 전후 설문을 같은 ID로 연결", "경험 항목 평균, 전후 변화와 중도 이탈"),
        ("H4", "보류 · 기존 계획 30개 입력, 평가자 3–5명", "같은 하이브리드 설정에서 검색만 켜고 끈 뒤 사람이 확인", "사실 정확성 (Factual Correctness), 인용 근거의 적절성 (Citation Support)"),
    ], size=21, accent=TEAL)
    d.text(71, 790, 1455, "H1–H3는 결과 수집 전입니다. H4는 이번 발표 범위에서 보류했습니다.", 21, MUTED)

    d.slide("모델 실행 환경과 설정", "부록  /  재현 정보", accent=PURPLE,
            foot="기록 근거  •  demo-build.json  ·  model-candidates-1-summary.json  ·  로컬 모델 가이드")
    build = read_report("demo-build.json")
    model, gen, judge = build["model"], candidates["generationSettings"], candidates["judgeSettings"]
    d.table(70, 196, [443, 1017], 78, [
        ("설정", "기록된 값"),
        ("사전 학습 모델", "Qwen3-4B  ·  Q4_K_M 양자화  ·  문맥 4,096 토큰"),
        ("실행 환경", "로컬 llama.cpp 서버 (Ollama 0.40.19 포함)  ·  RTX 4050 Laptop GPU, 6,141 MiB"),
        ("생성 설정", f"온도 {gen['temperature']}  ·  시드 {gen['seed']}  ·  사고 모드 끔  ·  제한 {gen['timeoutMs'] // 1000}초"),
        ("후보 생성·평가", f"{gen['promptVersion']} 최대 {gen['numPredict']} 토큰  /  {judge['promptVersion']} 최대 {judge['numPredict']} 토큰"),
        ("모델 체크섬 (SHA-256)", model["sha256"]),
    ], size=23, accent=PURPLE)
    d.text(71, 722, 1455, "사전 학습 모델을 로컬에서 사용했습니다. 논증 추출을 위한 미세 조정은 향후 과제입니다.", 25, MUTED)

    d.slide("자료 출처", "부록  /  기술 참고 자료")
    for i, (title, url, body) in enumerate([
        ("RageBait 저장소", "https://github.com/Jeminana/RageBait", "프로젝트 구현, 평가 파일, 설문, 캐릭터 이미지"),
        ("Qwen3 기술 보고서", "https://arxiv.org/abs/2505.09388", "사전 학습 모델과 다국어 처리 기술"),
        ("MediaWiki 검색 API", "https://www.mediawiki.org/wiki/API:Search", "주제별 위키백과 조회에 사용한 검색 기능"),
        ("ChatGPT 기능 안내", "https://help.openai.com/en/articles/9260256-chatgpt-capabilities-overview", "범용 대화형 AI의 활용 범위"),
        ("영국 주 4일 근무제 시범 자료", "https://www.4dayweek.com/uk-pilot-results", "게임 내 인용 예시에 사용하는 선별 자료"),
    ]):
        y = 196 + i * 114
        d.line(70, y, 1530, y)
        d.text(71, y + 9, 1450, title, 29, BLUE, True, link=url)
        d.text(71, y + 51, 1450, body, 22, MUTED)

    for title, left, right in [
        ("시연 보조 화면  /  설정과 반론",
         ("15-ko-setup", "02-topic-position", "한국어 경기 설정", SETUP),
         ("16-ko-exchange", "12-korean", "주장과 상대의 반론", ARENA)),
        ("시연 보조 화면  /  이의 제기와 결과",
         ("18-ko-challenge", "08-validated-fallacy", "2라운드  /  이의 인정과 원문", (445, 0, 1475, 787)),
         ("17-ko-results", "07-results", "5라운드  /  결과와 기준별 점수", (426, 85, 1494, 1008))),
        ("시연 보조 화면  /  말레이어와 인용",
         ("13-malay", "13-malay", "말레이어 토론", ARENA),
         ("11-scholar-citation", "11-scholar-citation", "학자 모드  /  영어 인용 자료", (1085, 530, 1473, 817))),
    ]:
        d.slide(title, "부록  /  오프라인 시연 화면", foot="실제 게임에서 캡처  •  시연 모드의 사전 설정 응답과 평가")
        for index, (asset, fallback, caption, crop) in enumerate([left, right]):
            x = 70 + 742 * index
            d.text(x, 194, 710, caption, 25, TEXT, True)
            captured(d, asset, fallback, x, 241, 718, 545, crop)

    if (BASE / "assets/screenshots/14-live-hybrid.png").is_file():
        d.slide("로컬 Qwen3 실행 예시", "부록  /  실제 모델 응답", accent=PURPLE,
                foot="별도 실행 사례  •  현재 공개 버전  •  영어 키보드 워리어  •  하이브리드")
        d.screenshot("14-live-hybrid", 70, 203, 936, 590, (424, 83, 1493, 858))
        section(d, 1040, 258, 484, "확인한 동작", "키보드 워리어가 찬성 측에서 영어 첫 발언을 생성했습니다. 사전 설정 응답으로 바뀌지 않았습니다.", PURPLE)
        section(d, 1040, 490, 484, "관찰된 한계", "플레이어의 발언이 없었는데도 동의하는 표현으로 시작했고, Microsoft 관련 주장에 인용이 없습니다.", GOLD)


def scripts():
    source = (BASE / "PRESENTATION_SCRIPT_KR_EN.md").read_text(encoding="utf-8")
    entries = re.findall(r"^## (\d{2} \| .+? \| \d+:\d\d)\n\n### 한국어\n\n(.*?)\n\n### English meaning\n", source, re.MULTILINE | re.DOTALL)
    assert len(entries) == MAIN_COUNT
    clock = 0
    korean = ["# RageBait 한국어 발표 대본", "본편 **11분 45초** · 시연 **2분 30초** 포함 · 부록은 질의응답용"]
    for title, notes in entries:
        minutes, seconds = map(int, title.rsplit(" | ", 1)[1].split(":"))
        korean.extend([f"## {title}", f"시작 시간 **{clock // 60}:{clock % 60:02}**", notes.strip()])
        clock += minutes * 60 + seconds
    assert clock == 705
    (BASE / "PRESENTATION_SCRIPT_KR.md").write_text("\n\n".join(korean) + "\n", encoding="utf-8")
    return entries


def main():
    prepare_assets()
    d = Deck(language="ko", main_count=MAIN_COUNT, filename=FILENAME, preview_dir="previews/kr")
    d.presentation.core_properties.title = "RageBait: 논쟁이 게임이 되다"
    d.presentation.core_properties.subject = "자연어 처리 기말 프로젝트"
    analysis = read_report("nlp-fixture-test.json")
    candidates = read_report("model-candidates-1-summary.json")
    modes = read_report("debate-modes.json")
    product(d)
    technology(d)
    evaluation(d, analysis, candidates, modes)
    closing(d)
    appendix(d, analysis, candidates, modes)
    playtest_evidence(d)
    future_slide(d)
    entries = scripts()
    for index, slide in enumerate(d.presentation.slides):
        d.current = slide
        if index < MAIN_COUNT:
            heading, body = entries[index]
            assert d.titles[index] == heading.split(" | ")[1]
            d.note(heading + "\n\n" + body.strip().replace("**", ""))
        elif not slide.has_notes_slide:
            d.note("질의응답 참고 자료입니다. " + d.titles[index])
    d.save()
    print(f"Korean edition saved with {MAIN_COUNT} main slides and {len(d.titles) - MAIN_COUNT} appendix slides.")


if __name__ == "__main__":
    main()
