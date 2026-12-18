import { useState } from "react";
import { Empty, ErrorBox, Loading } from "@/components/pixel";
import { number, percent, useApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const modes = ["2", "4", "8"] as const;
type Mode = typeof modes[number];
type Counts = { games: number; wins: number };
type Row = {
  bot_id: string;
  bot_name: string;
  version_id: string;
  version: string;
  rank: number;
  games: number;
  win_rate: number;
};
type Results = {
  games_by_mode: Record<Mode, number>;
  standings: {
    overall: (Row & { modes: Record<Mode, Counts> })[];
  } & Record<Mode, (Row & Counts)[]>;
};

export default function ContestWinRates({ slug }: { slug: string }) {
  const { data, loading, error } = useApi<Results>(`/contests/${slug}/standings?stage=final`, 60000);
  const [selected, setSelected] = useState<Mode | "overall">("overall");
  if (loading) return <Loading />;
  if (!data) return <ErrorBox message={error || "无法加载胜率榜"} />;

  const rows = data.standings[selected];
  const total = modes.reduce((sum, mode) => sum + data.games_by_mode[mode], 0);
  const overall = selected === "overall";
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl">全地图胜率榜</h2>
        <div className="flex border border-ink" aria-label="胜率榜人数" role="group">
          {(["overall", ...modes] as const).map((mode) => (
            <button key={mode} aria-pressed={selected === mode} onClick={() => setSelected(mode)}
              className={cn("h-9 px-3 whitespace-nowrap", selected === mode ? "bg-ink text-paper" : "hover:bg-blue-50")}>
              {mode === "overall" ? "总榜" : `${mode} 人`}
            </button>
          ))}
        </div>
      </div>
      <p className="m-0 text-ink-2">
        {overall
          ? "综合胜率取 2 人、4 人、8 人胜率的平均值，各占 1/3。仅统计打齐三种模式的版本，分榜保留各模式所有参赛版本。"
          : `${selected} 人胜率按各版本拿到第一名的次数除以该版本的参赛场次计算。`}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
        <span className="text-ink">{rows.length} 个版本上榜 · {overall ? "全赛" : selected + " 人场"}共 {number(overall ? total : data.games_by_mode[selected])} 场</span>
        {overall && modes.map((mode) => <span key={mode}>{mode} 人 {number(data.games_by_mode[mode])} 场</span>)}
      </div>
      <ErrorBox message={error} />
      {rows.length ? (
        <div className="pixel-frame overflow-x-auto p-0">
          <table className="ptable max-sm:[&_td]:px-2 max-sm:[&_th]:px-2" aria-label="胜率排行">
            <thead>
              <tr>
                <th>名次</th>
                <th>Bot 版本</th>
                <th className="right text-blue">{overall ? "综合胜率" : "胜率"}</th>
                {overall ? modes.map((mode) => <th className="right hidden sm:table-cell" key={mode}>{mode} 人胜率</th>) : <th className="right">第一名次数</th>}
                <th className="right hidden sm:table-cell">场次</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.version_id}>
                  <td className={cn("num", row.rank <= 3 ? "text-blue" : "text-ink-2")}>{row.rank}</td>
                  <td>
                    <a href={`/contests/${slug}/matches?version=${row.version_id}`} className="block min-w-28 break-words hover:text-blue">
                      {row.bot_name} <span className="text-ink-3">v{row.version}</span>
                    </a>
                    <div className="num mt-1 flex flex-wrap gap-x-3 text-xs text-ink-2 sm:hidden">
                      {"modes" in row ? modes.map((mode) => {
                        const { wins, games } = row.modes[mode];
                        return <span className="whitespace-nowrap" key={mode}>{mode} 人 {wins}/{games}</span>;
                      }) : <span>{number(row.games)} 场</span>}
                    </div>
                  </td>
                  <td className="right num font-bold whitespace-nowrap text-blue">{percent(row.win_rate, 2)}</td>
                  {"modes" in row ? modes.map((mode) => {
                    const { wins, games } = row.modes[mode];
                    return (
                      <td className="right num hidden whitespace-nowrap sm:table-cell" key={mode}>
                        {percent(wins / games, 2)}
                        <span className="block text-xs text-ink-3">{wins} / {games}</span>
                      </td>
                    );
                  }) : <td className="right num">{number(row.wins)}</td>}
                  <td className="right num hidden sm:table-cell">{number(row.games)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title="暂无符合条件的版本" />}
      <p className="m-0 text-sm text-ink-3">
        汇总所有批次、地图和种子的公开完赛记录。同一模式下每场等权，胜率按第一名次数 / 参赛场次计算。点击 Bot 版本可查看对局和回放。
      </p>
    </section>
  );
}
