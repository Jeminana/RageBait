"""Playtest findings and screenshot evidence shared by both decks."""

from layout import BASE, BLUE, GOLD, LINE, MUTED, PANEL, PURPLE, TEAL, TEXT

ASSETS = BASE / "assets" / "playtest"


def playtest_priorities(d):
    if d.language == "ko":
        heading = ("한계점 및 향후 개선 방향", "플레이테스트  /  개선 제안")
        foot = "12월 11일 비공식 테스트 · 6명 참여 · 항목별 응답 수 미집계 · 제안 단계"
        cards = [
            ("사용자 논제 응답 안정성", "사용자 논제에서 AI 응답 없음이 반복됐습니다.",
             "응답 실패 원인을 확인하고, 실패한 턴의 재시도와 채점 방식을 검토합니다."),
            ("명확하고 새로운 반론", "AI가 누구의 주장을 말하는지 혼동됐고, 답변 반복이 보고됐습니다.",
             "플레이어 주장의 출처를 밝히고 쉽게 바꿔 말한 뒤, 새 질문에 직접 답하도록 개선합니다."),
            ("읽기 쉬운 문장과 논제", "일부 문장과 사용자 논제는 뜻이나 찬반 구도가 불분명했습니다.",
             "안내 문구를 다듬고, 찬반 입장이 분명한 논제 예시를 제공합니다."),
            ("토론 시간과 질의", "상대 발언이 끝나기를 기다리는 시간이 길다는 의견이 나왔습니다.",
             "‘질의 없음’으로 상대가 발언을 일찍 마칠 수 있게 하거나, 3·5·10분 자유 토론을 검토합니다."),
        ]
    else:
        heading = ("Make the debate sharper", "PLAYTEST FINDINGS  /  FUTURE IMPROVEMENTS")
        foot = "11 December informal playtest · Six participants · No counts per comment · Proposed work"
        cards = [
            ("Reliable replies on custom motions", "One match showed repeated missing AI replies.",
             "Investigate reply failures and review retries and scoring for failed turns."),
            ("Clearer, fresher rebuttals", "Testers reported unclear attribution and repeated replies.",
             "Attribute and paraphrase the player’s point, then answer the latest question directly."),
            ("Clear wording and motions", "Some sentences were hard to follow and some motions felt too informal.",
             "Simplify prompts and offer examples of motions with clear sides."),
            ("Faster debate flow", "Waiting for the opponent’s turn to end felt too long.",
             "Try a No POI option that lets the speaker end early, or a continuous 3-, 5-, or 10-minute debate."),
        ]
    d.slide(*heading, accent=BLUE, foot=foot)
    for index, (title, finding, proposal) in enumerate(cards):
        x = 70 + index % 2 * 746
        y = 190 + index // 2 * 319
        ink = (BLUE, PURPLE, TEAL, GOLD)[index]
        d.rect(x, y, 712, 291, PANEL, LINE)
        d.rect(x, y, 712, 5, ink)
        d.text(x + 26, y + 29, 660, title, 34, ink, True, max_h=50)
        d.text(x + 26, y + 92, 660, finding, 29, TEXT, max_h=79)
        d.text(x + 26, y + 182, 660, proposal, 26, MUTED, max_h=94)


def playtest_evidence(d):
    if d.language == "ko":
        heading = ("플레이테스트 화면", "질의응답  /  12월 11일")
        foot = "말레이어 테스트 화면 일부 · 사례별 관찰 내용"
        custom_title, poi_title = "사용자 논제에서 응답 누락", "답변 반복에 대한 이의"
        custom_body = "식당 업무 분담 논제에서 AI 응답 없음이 반복됐고, 결과는 78–0이었습니다."
        poi_body = "5라운드에서 플레이어가 답변 반복을 지적했습니다."
        poi_limit = "이 화면에서 확인할 수 있는 내용은 지적과 그에 대한 답변입니다."
        notes = (
            "질의응답 참고 자료입니다. 식당 업무 분담 논제에서 AI 응답 없음이 여러 라운드에 표시됐고 "
            "최종 점수는 78 대 0이었습니다. 화면만으로 응답 실패 원인을 확인할 수는 없습니다. "
            "토론 상대 모델에는 플레이어의 주장을 바꿔 말하라는 지시가 있습니다. 역할이 혼동됐다는 의견은 "
            "출처를 명확히 표시해 달라는 피드백으로 기록했습니다. 반복 사례의 화면은 플레이어의 지적과 "
            "그에 대한 답변을 보여 줍니다. 앞선 답변은 화면에 포함되지 않았습니다."
        )
    else:
        heading = ("What we saw in the playtest", "Q&A  /  11 DECEMBER")
        foot = "Selected excerpts from Malay-language play"
        custom_title, poi_title = "Missing AI replies on a custom motion", "Player calls out repetition"
        custom_body = "A restaurant-work motion showed repeated “No AI reply” messages and ended 78–0."
        poi_body = "In Round 5, the player asked the AI to stop repeating itself."
        poi_limit = "The screenshot captures the complaint and reply. Earlier turns are outside the frame."
        notes = (
            "Backup slide for Q&A. The custom-motion screenshots show repeated missing replies and a 78–0 "
            "result. They do not identify why replies failed. The live debate prompt already asks the model to "
            "paraphrase the player's point. Testers' confusion supports clearer attribution. The POI screenshot "
            "documents a complaint about repetition and the model's response. Earlier replies are unavailable."
        )
    d.slide(*heading, accent=BLUE, foot=foot)
    d.rect(70, 188, 840, 633, PANEL, LINE)
    d.rect(940, 188, 590, 633, PANEL, LINE)
    d.text(95, 211, 790, custom_title, 32, BLUE, True)
    d.text(965, 211, 540, poi_title, 32, GOLD, True)
    d.picture(ASSETS / "custom-motion-fallback.png", 95, 279, 518, 255, (810, 589, 1187, 775), outline=True)
    d.picture(ASSETS / "custom-motion-result.png", 95, 556, 790, 69, (609, 323, 1113, 367), outline=True)
    d.text(95, 687, 790, custom_body, 27, TEXT, max_h=88)
    d.picture(ASSETS / "repetition-poi.png", 965, 273, 483, 395, (6, 44, 407, 372), outline=True)
    d.text(965, 687, 540, poi_body, 25, TEXT, max_h=65)
    d.text(965, 754, 540, poi_limit, 22, MUTED, max_h=59)
    d.note(notes)
