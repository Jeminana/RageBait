# RageBait · AI 토론 게임과 논증 평가

RageBait는 글로 토론을 연습할 수 있는 브라우저 게임이자 자연어 처리(NLP) 수업 프로젝트입니다. 논제를 고르고 찬성 또는 반대 입장에서 상대와 다섯 라운드 동안 주장을 주고받습니다. 라운드별 분석과 채점 결과를 확인하며 어떤 논점이 주제에 맞았는지, 근거가 충분했는지 살펴볼 수 있습니다. 게임 화면과 상대의 답변은 한국어, 영어, 말레이어로 제공됩니다.

이 프로젝트의 연구 질문은 **주장·이유·근거를 구조화하여 제공하면 대규모 언어 모델이 논증의 품질을 더 잘 평가할 수 있는가?**입니다. 규칙 기반 분석기를 구현하고, 로컬 Qwen3가 평가한 결과를 사람의 평가와 비교했습니다. 개별 NLP 기능의 성능도 별도로 측정했습니다.

**English overview.** RageBait is a five-round browser debate game and an NLP course project. It combines rule-based argument analysis with an optional local Qwen3 opponent. The evaluation compares model judgments with human ratings and measures individual NLP components on separate test sets. The default scripted mode runs without downloading a model.

## 제출 자료 · Course submission

| 자료 | 내용 |
| --- | --- |
| [한국어 시연 영상](demo/RageBait_Cats_vs_Dogs_Korean_2min.mp4) | 고양이 대 개 논제의 찬성 측 플레이. 2분 분량으로 다섯 라운드와 최종 결과를 보여 줍니다. |
| [확장 NLP 실험](evaluation/topic-relevance/TOPIC_RELEVANCE_EXPERIMENT.md) | 기본 규칙, 표제어 추출을 적용한 규칙, MiniLM의 주제 관련성 비교 |
| [인간 평가 보고서](docs/FINAL_HUMAN_EVALUATION_REPORT.md) · [집계 결과 CSV](docs/FINAL_EVALUATION_RESULTS.csv) | 논증 품질 실험과 게임 플레이 피드백 |
| [문서 목차 · Documentation](docs/README.md) | 프로젝트 명세, 실행 가이드, 실험 설계, 결과 보고서, 발표 준비 자료 |

## 실행 방법 · Quick start

Node.js 22.18 이상이 필요합니다. 저장소 루트에서 다음 명령을 실행한 뒤 Vite가 표시하는 주소를 브라우저에서 엽니다.

```sh
npm ci
npm run dev
```

기본 설정은 **고양이 대 개 · 찬성 · Debater · 진영별 1분**입니다. 기본 시연 모드는 미리 작성된 답변과 채점 규칙으로 실행되며 모델 다운로드나 API 키가 필요 없습니다. 페이지를 새로고침하면 진행 중인 경기가 초기화됩니다. 모델이 생성하는 답변을 사용하려면 [로컬 Qwen3 설정 가이드](docs/LOCAL_OPPONENT.md)를 참고하세요.

```sh
npm test
npm run build
```

## 게임 방식

| 모드 | 특징 |
| --- | --- |
| **Keyboard Warrior** | 도발적인 상대와 겨룹니다. 상대 발언에서 논리적 오류를 발견하면 해당 구절을 지목해 이의를 제기할 수 있습니다. |
| **Debater** | 상대가 내 주장의 이유를 검토하고 반론을 제시합니다. |
| **Scholar** | 근거 중심의 토론을 진행하고, 마지막에 양측의 논점을 정리합니다. |

매 라운드는 찬성 측부터 시작합니다. **Enter**로 발언을 보내고 **Shift+Enter**로 줄을 바꿉니다. **내 발언 마치기**를 누르면 입력 중인 내용까지 제출합니다. 상대 발언 중에는 짧은 질문(POI)을 보내거나 **질문 없이 진행**을 눌러 다음 단계로 넘어갈 수 있습니다.

Keyboard Warrior와 Debater는 **논리, 반론, 관련성, 일관성, 근거**를 각 5점 만점으로 평가합니다. 다섯 라운드의 총점으로 승패를 정하며, 총점이 같으면 마지막 논쟁을 기준으로 판정합니다. Scholar에서는 양측의 핵심 논점을 정리하며, 로컬 모델을 사용할 때는 토론을 이어갈 질문도 제안할 수 있습니다.

## NLP 구성

1. **논증 분석.** 규칙 기반 분석기가 논제, 현재 발언, 앞선 발언을 입력받아 주장·이유·근거의 위치를 찾습니다. 논리적 오류 후보, 이전 주장과의 일관성, 주제 관련성도 확인합니다. 논증 구간 추출은 한국어·영어·말레이어를 지원하며, 규칙 기반 오류·일관성·관련성 검사는 영어를 대상으로 합니다.
2. **상대 답변 생성.** Hybrid 모드는 토론 기록과 구조화된 분석 결과를 로컬 Qwen3에 제공합니다. LLM-only 모드는 같은 토론 정책을 적용하면서 토론 기록을 사용합니다.
3. **논증 평가.** 상대 답변 생성과 채점을 별도 요청으로 처리합니다. 심판은 평가 기준에 따라 점수를 매기고, 이의 제기에서 지목한 발언을 확인합니다.

게임 화면은 React와 TypeScript로 구현하고 Vite로 실행합니다. 게임 엔진은 라운드 진행과 채점을 관리하며, 분석기·상대·심판은 별도 인터페이스를 사용합니다. [논증 분석 가이드](docs/ARGUMENT_ANALYSIS.md) · [로컬 모델 및 비교 실험](docs/LOCAL_OPPONENT.md)

## 평가 결과 · Evaluation highlights

- **논증 품질.** 평가자 9명이 사전에 고정한 영어 논증 30쌍을 평가했습니다. 주 분석에서 Qwen3는 구조화된 분석을 사용한 경우와 사용하지 않은 경우 모두, 사람의 다수결이 나온 **29쌍 중 8쌍**에서 일치했습니다. 구조화된 입력을 추가했을 때 점수 오차는 소폭 줄었고 판정 일치율은 그대로였습니다. [인간 평가 보고서](docs/FINAL_HUMAN_EVALUATION_REPORT.md) · [연구 결론](docs/FINAL_RESEARCH_CONCLUSIONS.md)
- **주제 관련성.** 사람이 평가한 Touché 테스트 140쌍에서 macro-F1은 기본 규칙 **0.723**, 표제어 적용 규칙 **0.734**, MiniLM **0.673**이었습니다. 별도의 합성 테스트 140쌍에서는 MiniLM이 **0.581**로 가장 높았습니다. 합성 라벨은 독립 검토를 거치지 않았습니다. [실험 보고서](evaluation/topic-relevance/TOPIC_RELEVANCE_EXPERIMENT.md) · [데이터와 재현 방법](evaluation/topic-relevance/DATASET_DOCUMENTATION.md)
- **구성 요소의 한계.** SNLI 표본에서 규칙은 모순 사례 40건을 모두 놓쳤습니다. IAM에서 구성한 발언 100건에서 근거 구간의 정확 일치 F1은 **0.075**였으며, 근거 문장의 위치를 찾아도 이유로 분류하는 경우가 많았습니다. [구성 요소별 결과](evaluation/topic-relevance/EXPANDED_COMPONENT_BASELINES.md)

## 시연 팁

- 입력창 아래의 예시 메뉴에서 **강한 반론**을 선택할 수 있습니다. 기본 시연 모드의 Debater에서 다섯 라운드에 사용하면 점수제 승리 흐름을 확인할 수 있습니다.
- 같은 모드의 찬성 측에서 **논리 오류 예시**를 사용하면 상대의 이의 제기를 볼 수 있습니다.
- 출처를 보여 주려면 주소 끝에 `?study=h3`를 붙여 Scholar와 출처가 연결된 논제를 선택하세요. 이 경로는 기존 연구용 논제와 규칙을 사용합니다. [영어 빠른 시연 대본](demo/Cats_vs_Dogs_English_Copy_Paste.md) · [시연 리허설](docs/DEMO_REHEARSAL.md)

<a id="follow-up-playtest-feedback"></a>

## 후속 개선

플레이테스트에서는 인용한 상대 발언을 플레이어의 주장으로 잘못 해석한 사례가 있었습니다. 주장 단위로 원래 화자와 인용 관계를 추적하는 방법을 다음 개선 과제로 제안합니다. 결과 화면의 논점 요약 설명, 상대의 말투, 동점 처리 방식도 후속 검토 대상입니다. [플레이테스트 피드백](docs/QUALITATIVE_GAMEPLAY_FEEDBACK.md) · [개선 사항과 한계](docs/SYSTEM_IMPROVEMENTS_AND_LIMITATIONS.md)

Vite 서버로 실행 중에는 게임 화면의 버그 신고와 의견 보내기 기능을 사용할 수 있습니다. 제출 내용은 서버를 실행하는 컴퓨터의 `.ragebait-runtime/bug-reports/`와 `.ragebait-runtime/feedback/`에 저장됩니다.
