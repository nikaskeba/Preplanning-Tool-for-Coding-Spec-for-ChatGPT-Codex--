interface CompletenessMeterProps {
  score: number;
  missing: string[];
}

export const CompletenessMeter = ({ score, missing }: CompletenessMeterProps) => {
  return (
    <section className="panel completeness-panel">
      <div className="meter-row">
        <strong>Completeness: {score}%</strong>
        <progress max={100} value={score} />
      </div>
      {missing.length > 0 && (
        <ul>
          {missing.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
};
