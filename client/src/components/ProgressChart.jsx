/**
 * Progress Chart Component
 * SVG-based bar chart for weekly progress visualization
 */

function ProgressChart({ data }) {
    if (!data || data.length === 0) {
        return (
            <div className="chart-empty">
                <p>No data to display yet. Start tracking problems!</p>
            </div>
        );
    }

    const maxValue = Math.max(...data.map(d => Math.max(d.added, d.completed)), 1);
    const chartHeight = 200;
    const chartWidth = 100; // percentage based
    const barWidth = 100 / data.length / 2.5;
    const gap = 100 / data.length;

    return (
        <div className="chart-container">
            <svg viewBox={`0 0 100 ${chartHeight + 30}`} preserveAspectRatio="xMidYMid meet" className="progress-chart">
                {/* Grid lines */}
                {[0, 25, 50, 75, 100].map(pct => (
                    <line
                        key={pct}
                        x1="0"
                        y1={chartHeight - (pct / 100) * chartHeight}
                        x2="100"
                        y2={chartHeight - (pct / 100) * chartHeight}
                        stroke="var(--border-color)"
                        strokeWidth="0.2"
                    />
                ))}

                {/* Bars */}
                {data.map((d, i) => {
                    const addedHeight = (d.added / maxValue) * (chartHeight - 10);
                    const completedHeight = (d.completed / maxValue) * (chartHeight - 10);
                    const x = i * gap + gap / 4;

                    return (
                        <g key={d.week}>
                            {/* Added bar */}
                            <rect
                                x={x}
                                y={chartHeight - addedHeight}
                                width={barWidth}
                                height={addedHeight}
                                fill="var(--accent-primary)"
                                opacity="0.4"
                                rx="1"
                            />
                            {/* Completed bar */}
                            <rect
                                x={x + barWidth + 1}
                                y={chartHeight - completedHeight}
                                width={barWidth}
                                height={completedHeight}
                                fill="var(--success)"
                                rx="1"
                            />
                            {/* Week label */}
                            <text
                                x={x + barWidth}
                                y={chartHeight + 12}
                                fontSize="4"
                                fill="var(--text-muted)"
                                textAnchor="middle"
                            >
                                {d.week.split('-W')[1] ? `W${d.week.split('-W')[1]}` : d.week}
                            </text>
                        </g>
                    );
                })}
            </svg>

            {/* Legend */}
            <div className="chart-legend">
                <div className="legend-item">
                    <div className="legend-color" style={{ background: 'var(--accent-primary)', opacity: 0.4 }}></div>
                    <span>Added</span>
                </div>
                <div className="legend-item">
                    <div className="legend-color" style={{ background: 'var(--success)' }}></div>
                    <span>Completed</span>
                </div>
            </div>
        </div>
    );
}

export default ProgressChart;
