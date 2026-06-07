import { DISCOVERY_ANSWER_HINT } from "@/lib/requirements-quality";

type Props = {
  prompt: string;
  appName: string;
  questions: string[];
  turns: Array<{ questions: string[]; answer: string; answeredAt: string }>;
  progress?: { asked: number; max: number };
  answer: string;
  busy: boolean;
  error?: string;
  onAnswer: (value: string) => void;
  onContinue: () => void;
};

export function DiscoveryView({
  prompt,
  appName,
  questions,
  turns,
  progress,
  answer,
  busy,
  error,
  onAnswer,
  onContinue
}: Props) {
  return (
    <div className="discovery-view">
      <div className="discovery-header flow-in">
        <p className="discovery-eyebrow">Shaping · {appName}</p>
        <p className="discovery-prompt">{prompt}</p>
      </div>

      <div className="discovery-card flow-in delay-1">
        <div className="discovery-card-head">
          <span>Quick questions</span>
          {progress && <b>{progress.asked}/{progress.max}</b>}
        </div>

        <p className="discovery-hint">{DISCOVERY_ANSWER_HINT}</p>

        {error && <p className="discovery-error">{error}</p>}

        {turns.map((turn) => (
          <div key={turn.answeredAt} className="discovery-turn">
            {turn.questions.map((q) => (
              <p key={q} className="discovery-q"><span>Q</span>{q}</p>
            ))}
            <p className="discovery-a"><span>A</span>{turn.answer}</p>
          </div>
        ))}

        {questions.map((question, index) => (
          <p key={`${question}-${index}`} className="discovery-current-q">
            <span>{index + 1}</span>{question}
          </p>
        ))}

        <textarea
          value={answer}
          onChange={(event) => onAnswer(event.target.value)}
          placeholder="e.g. kitchen, trash, bathroom · 4 people · weekly"
          rows={3}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onContinue();
            }
          }}
        />
        <button type="button" className="landing-summon discovery-continue" onClick={onContinue} disabled={busy || !answer.trim()}>
          <span>{busy ? "Working…" : "Continue"}</span>
        </button>
      </div>
    </div>
  );
}
