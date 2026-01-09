import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { AspectRating, ASPECT_LABELS } from '../types';

interface AspectRadarChartProps {
  ratings: AspectRating;
  width?: string | number;
  height?: number;
}

const AspectRadarChart: React.FC<AspectRadarChartProps> = ({ ratings, width = '100%', height = 300 }) => {

  const data = Object.keys(ratings).map((key) => {
    const k = key as keyof AspectRating;
    return {
      subject: ASPECT_LABELS[k],
      A: ratings[k],
      fullMark: 10,
    };
  });

  return (
    <div className="w-full flex justify-center items-center" style={{ height: height }}>
      {/* Fix: Cast width to any to satisfy ResponsiveContainer's specific percentage template literal type which expects number | `${number}%` */}
      <ResponsiveContainer width={width as any} height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#475569" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
          <Radar
            name="Rating"
            dataKey="A"
            stroke="#8b5cf6"
            strokeWidth={3}
            fill="#8b5cf6"
            fillOpacity={0.4}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
            itemStyle={{ color: '#c4b5fd' }}
            formatter={(value: number) => [value.toFixed(1), 'Score']}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AspectRadarChart;