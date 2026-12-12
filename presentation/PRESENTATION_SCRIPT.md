# RageBait speaker script

The main deck runs 11:45, including a 2:30 demonstration. Appendix slides are for Q&A. The notes below are embedded in PowerPoint.

## 01 | RageBait | 0:15

Hi, I’m Najmi from Hanyang ERICA. RageBait is a competitive debate game. You bring an argument, the opponent pushes back, and the match turns the exchange into a score. NLP makes each of those steps possible.

## 02 | Motivation & purpose | 0:45

Why not turn arguments into a game? On social media, a good disagreement can become interesting quickly, but the thread usually has no shared rules or clear finish. A general AI chatbot makes it easy to start talking, and you can ask it to debate you. I wanted a format where the competition is already built in. In RageBait, you pick a position, face an opponent, and try to win on the strength of your case. That gives players room to practise reasoning and argumentation while they play. Any effect on learning would need a separate study. Here’s what a match looks like.

## 03 | Product overview & scenarios | 0:45

Start by choosing a motion and taking the Agree or Disagree side. The opponent gets the opposite position, and Agree opens each round. In the timed match, both sides get a speaking slot. After five rounds, the game adds up the scores and announces a winner. If the totals tie, the judge uses the last exchange to decide. The pictured motion is the preset four-day workweek. Pineapple on pizza and AI in education are examples you could enter with the local model enabled. The game supports English, Korean and Malay. The next choice is who you want to face.

## 04 | Choose your opponent | 0:30

Keyboard Warrior is written to use sarcasm and competitive rhetoric, with room for occasional deliberate fallacies. Debater targets your premises and is encouraged to support claims. Scholar is more analytical and requires evidence for factual assertions. These are the policies each opponent receives. The pilot also tested whether replies could meet those policies, and the acceptance rates were uneven. Let’s enter the arena.

## 05 | Enter the Arena | 2:30

**0:00–0:25 · Setup.** I’ll pick the four-day workweek, take Agree, and choose Debater. This demonstration uses the scripted fixture so we can see the match from start to finish without waiting for a model. The fixture supplies preset scores and replies.

**0:25–0:55 · Opening and response.** Here’s the case I’d make: a shorter week gives workers more recovery time if employers stagger their days off and keep services open. I’ll send it and end my turn. The opponent pushes back on the trade-off.

**0:55–1:25 · Challenge.** In the recorded second exchange, I use a deliberately flawed case. It jumps from one policy choice to having to accept every extreme version. The opponent calls out that jump and explains the missing link. The final review shows the matched passage and the validated challenge.

**1:25–1:55 · Evaluation and result.** We’re jumping to the completed five-round match here. Each side has a breakdown from the same five-criterion rubric, out of 25 per round. The final screen includes the scores, the reasoning behind them, and the winner.

**1:55–2:20 · Languages and evidence.** These are the Korean and Malay arenas. The match language controls the interface and scripted reply. Here’s the Scholar fixture with a source attached to a specific claim.

**2:20–2:30 · Transition.** That’s the game loop. The next slides show how the local model and the game engine handle those steps when you use the model engine.

## 06 | System architecture | 0:30

The game keeps track of the debate history. The hybrid opponent can extract structure from the latest argument, then use those fields alongside the motion, history, mode policy and available sources. After the exchange, a separate judge call reads the debate and evidence. Validators check the responses, and the game engine applies the rules and updates the score. I’ll start with the text analysis.

## 07 | Understanding the argument | 0:45

Take this example from the analyzer’s held-out fixture. It extracts “A tool library could save households money” as the claim. The next sentence, about borrowing a drill instead of buying one, is the supporting reason. The evidence field is empty because this example provides no evidence span. The analyzer uses linguistic patterns to extract exact text spans, lexical overlap to compare relevance and consistency, and rules to flag possible fallacies and claim types. If a module is unavailable or returns an invalid output, the configured local model can try to fill that field. The rules are fast, but paraphrasing can defeat word overlap.

## 08 | Generating the opposing argument | 0:45

Both conditions use the same local Qwen3 checkpoint, debate context and opponent policy. The hybrid condition adds structured analysis, including the extracted claim and reasons. Retrieval was off for both arms of the matched comparison. In gameplay, retrieval is controlled separately by mode. It can pull from the curated motion catalog and look up Wikipedia excerpts for evidence-seeking turns. A reply can then link a claim to an excerpt. Imagine the player says a staggered schedule protects coverage. The relevant rebuttal asks who covers busy shifts when several workers are off. Whether the hybrid produces better replies is the question for our blind comparison.

## 09 | What makes a good argument? | 0:45

Consider whether university attendance should be optional. The first response attacks the people who disagree and makes a sweeping claim with no support. The second gives a reason and offers an alternative for assessing learning. We score five dimensions: logic, counterargument, relevance, consistency and support. Each is worth up to five points. The right kind of support depends on the claim. A factual claim needs verifiable evidence. A preference needs coherent reasons, and a hypothetical needs plausible assumptions and a valid chain of reasoning. A mixed claim can require more than one of those.

## 10 | How does the AI judge work? | 0:45

The judge reads the exchange and gives each side its own rubric scores, with reasons and evidence feedback where applicable. It also checks natural-language fallacy challenges. Here, one permitted absence supposedly leads to nobody attending university. A valid challenge explains why that leap does not follow. The system checks the returned JSON, the score range, and the exact passages quoted. Then the game engine applies its score caps and tallies the round. The H3 build also applies mode-dependent HP penalties. Format and quotation checks help catch bad outputs. Whether the judgment itself agrees with people remains an empirical question.

## 11 | Benchmark & experimental results | 1:00

The component results come from two held-out synthetic cases per task. Fallacy detection got both labels right. Consistency got one right, and relevance missed both relevant examples. Mining matched both annotated examples exactly, but neither had a positive evidence span. This is an implementation check, and the relevance misses tell us where to improve. The matched models both produced 30 usable reply pairs. Average generation took 3.96 seconds for hybrid and 3.71 for LLM-only. The retrieval comparison also completed 30 pairs and returned 33 citation links with retrieval on. Human citation accuracy remains unmeasured. In the separate four-input English mode pilot, accepted replies were four for Keyboard Warrior, one for Debater, and zero for Scholar. Evidence checks drove the rejections. The appendix has the metrics and conditions.

## 12 | Human evaluation | 1:00

There are no human results to report yet. H1 compares the AI judge with independent people scoring the same argument pairs. The plan is 30 pairs with three to five ratings each. We’ll look at agreement, scoring error and the winner decision. For H2, raters see two anonymized replies to the same turn and score each before choosing a preference. The plan is 15 to 20 participants with about six pairs each. H3 is about how a complete match feels, including enjoyment, challenge, fairness, satisfaction and willingness to play again. It uses the earlier HP-based study build and targets 15 to 20 players. H4 describes how people could verify claims and citations with and without retrieval. That study is deferred for this presentation.

## 13 | Competitive comparison | 0:30

Social media gives people a place to discuss topics with each other. A general chatbot like ChatGPT can play an opponent, run rounds or score an argument if you ask it to. RageBait makes those choices part of starting a match. The rules, personas, challenges and winning condition are already there. Conversation is the interaction. Competition is the experience.

## 14 | Future improvements | 0:45

Six people tried the game in an informal playtest. In one custom-motion match, the game repeatedly displayed “No AI reply” and the match ended 78–0. We’d investigate those failures and how they affect scoring. Testers also flagged unclear wording, informal motions, and replies that seemed to repeat earlier answers. We’d make the debate propositions clearer and have the AI attribute and paraphrase the player’s point before answering the latest question. To reduce waiting, testers suggested a “No POI” button that lets the current speaker end early, or a continuous debate with a three-, five-, or ten-minute timer. These are proposals for the next iteration.

## 15 | Conclusion | 0:15

RageBait uses NLP to understand what you argue, challenge it with a counterargument, and evaluate the exchange. That’s how arguments become gameplay. Thank you. I’m happy to take questions.
