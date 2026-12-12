# RageBait demonstration guide

The presentation allocates **2:30** for the demo. Slide 5 introduces the current public timed game. Use the [offline walkthrough](DEMO_WALKTHROUGH.html) or appendix A12–A15 for a predictable run. The fixture provides scripted replies, citations and rubric scores. The completed five-round match was captured with browser-controlled time advancement.

| Time | Screen | What to show |
| --- | --- | --- |
| 0:00–0:25 | Setup | Select English, the preset four-day workweek, Agree and Debater. Start a one-minute-per-side match. |
| 0:25–0:55 | Exchange | Send the recovery-and-shift-coverage argument below. If a point of information appears, decline it and end your turn. Point out the reply’s coverage trade-off. |
| 0:55–1:25 | Confirmed challenge | Use the saved Round 2 view. The fixture opponent identifies an unsupported leap in the player's deliberately flawed argument. The results include the matched quote and challenge verdict. |
| 1:25–1:55 | Evaluation and results | Show each criterion, the five-round summary, final points and winner. |
| 1:55–2:20 | Languages and evidence | Show the Korean and Malay arenas, then expand the Scholar fixture’s cited claim and source excerpt. |
| 2:20–2:30 | Transition | Return to the deck. Explain that the architecture slides describe model-backed gameplay. |

> A four-day workweek can give workers more time to recover if employers stagger their days off to keep services open.

## Room setup

1. From the repository root, run `npm.cmd ci` if dependencies are missing, then `npm.cmd run dev -- --host 127.0.0.1 --port 5179`. Open the printed URL. Select **Scripted fixture** if the engine picker is visible.
2. Open `DEMO_WALKTHROUGH.html` from disk before presenting. Press **Start timed walkthrough** for automatic pacing. The arrow keys step through scenes. Space pauses or resumes the timer when focus is outside a button.
3. If opening the application or waiting for the first reply takes longer than planned, show the recorded screenshots. The public game keeps the opponent’s speaking slot open until its timer expires. Use the saved results for the complete match within the presentation window.

To reproduce the challenge in the fixture, use **Try a fixture argument → Fallacy example**, submit it, and end your turn. Open the relevant round from the final result. For a citation, select Scholar and submit an opener on the four-day workweek. Expand the **4 Day Week Global · UK pilot** entry in the opponent’s argument and scroll within that pane.

For the optional local-model test, use the [local opponent guide](../docs/LOCAL_OPPONENT.md). The live model is unnecessary for the timed presentation. A labeled scripted fallback indicates that the displayed reply came from the fixture.

The public timed route and the H3 study route serve different purposes. H3 retains the earlier HP and Final Stand rules. Use the [study instructions](../docs/STUDY_RUN.md) when collecting H3 data.

## 한국어 발표 시연

[한국어 오프라인 시연](DEMO_WALKTHROUGH.html#ko)을 열고 **자동 시연 시작**을 누르면 2분 30초 동안 진행됩니다. 같은 파일에 영어 화면이 나오면 **한국어** 버튼으로 바꿀 수 있습니다. 한국어 발표 자료의 5번 슬라이드에서 시작하고, 마지막 장면에서 6번 시스템 구조로 돌아갑니다. 발표 중에는 부록 A11–A13도 사용할 수 있습니다. [시간별 한국어 대본](PRESENTATION_SCRIPT_KR.md)
