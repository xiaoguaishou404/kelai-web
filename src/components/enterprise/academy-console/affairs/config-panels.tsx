import { useMemo, useState } from "react";
import { CalendarDays, Clock3, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import type { PeriodSlot, PeriodType, Term, Venue } from "@/lib/affairs";
import { EmptyLine, Field, PanelHead, Segmented, StatRow, StatusTag, type Notify } from "./shared";

const periodTypeLabels: Record<PeriodType, string> = {
  morning_self: "早自习",
  morning: "上午",
  afternoon: "下午",
  evening_self: "晚自习",
};

type SlotConfig = {
  count: number;
  start: string;
  duration: number;
  gap: number;
};

const defaultConfigs: Record<PeriodType, SlotConfig> = {
  morning_self: { count: 1, start: "07:30", duration: 20, gap: 10 },
  morning: { count: 4, start: "08:00", duration: 45, gap: 10 },
  afternoon: { count: 4, start: "14:00", duration: 45, gap: 10 },
  evening_self: { count: 2, start: "18:30", duration: 45, gap: 10 },
};

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const toTime = (minutes: number) => {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const configsFromSlots = (slots: PeriodSlot[]): Record<PeriodType, SlotConfig> => {
  const result = { ...defaultConfigs };
  (Object.keys(periodTypeLabels) as PeriodType[]).forEach((type) => {
    const list = slots.filter((slot) => slot.type === type).sort((a, b) => a.sortOrder - b.sortOrder);
    if (list.length === 0) return;
    result[type] = {
      count: Math.min(5, list.length),
      start: list[0].startTime,
      duration: Math.max(5, toMinutes(list[0].endTime) - toMinutes(list[0].startTime)),
      gap: list[1] ? Math.max(0, toMinutes(list[1].startTime) - toMinutes(list[0].endTime)) : 10,
    };
  });
  return result;
};

const buildSlots = (type: PeriodType, config: SlotConfig, orderStart: number, existing: PeriodSlot[]): PeriodSlot[] => {
  const existingOfType = existing.filter((slot) => slot.type === type).sort((a, b) => a.sortOrder - b.sortOrder);
  let cursor = toMinutes(config.start);
  return Array.from({ length: config.count }, (_, index) => {
    const start = cursor;
    const end = start + config.duration;
    cursor = end + config.gap;
    return {
      id: existingOfType[index]?.id ?? crypto.randomUUID(),
      name: `${periodTypeLabels[type]} ${index + 1}`,
      type,
      sortOrder: orderStart + index,
      startTime: toTime(start),
      endTime: toTime(end),
    };
  });
};

export function AffairsConfigPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const [tab, setTab] = useState<"terms" | "venues" | "periods">("terms");
  const [termDraft, setTermDraft] = useState<Term | null>(null);
  const [venueDraft, setVenueDraft] = useState<Venue | null>(null);
  const [configs, setConfigs] = useState<Record<PeriodType, SlotConfig>>(() => configsFromSlots(state.affairs.periodSlots));

  const terms = [...state.affairs.terms].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const venues = state.affairs.venues;
  const slots = [...state.affairs.periodSlots].sort((a, b) => a.sortOrder - b.sortOrder);
  const preview = useMemo(() => {
    let order = 0;
    return (Object.keys(periodTypeLabels) as PeriodType[]).flatMap((type) => {
      const generated = buildSlots(type, configs[type], order, state.affairs.periodSlots);
      order += configs[type].count;
      return generated;
    });
  }, [configs, state.affairs.periodSlots]);
  const previewChanged = JSON.stringify(preview.map((item) => [item.name, item.startTime, item.endTime])) !==
    JSON.stringify(slots.map((item) => [item.name, item.startTime, item.endTime]));

  const saveTerm = () => {
    if (!termDraft) return;
    if (!termDraft.name.trim()) return notify("请填写学期名称");
    const exists = state.affairs.terms.some((item) => item.id === termDraft.id);
    const nextTerms = exists
      ? state.affairs.terms.map((item) => item.id === termDraft.id ? termDraft : item)
      : [...state.affairs.terms, termDraft];
    const normalized = termDraft.isCurrent
      ? nextTerms.map((item) => ({ ...item, isCurrent: item.id === termDraft.id }))
      : nextTerms;
    replaceAffairs({ ...state.affairs, terms: normalized });
    notify("学期已保存");
    setTermDraft(null);
  };

  const saveVenue = () => {
    if (!venueDraft) return;
    if (!venueDraft.name.trim()) return notify("请填写场地名称");
    const exists = venues.some((item) => item.id === venueDraft.id);
    replaceAffairs({
      ...state.affairs,
      venues: exists ? venues.map((item) => item.id === venueDraft.id ? venueDraft : item) : [...venues, venueDraft],
    });
    notify("场地已保存");
    setVenueDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="教务配置"
        meta="学期、场地与节次是教学计划和排课的基础数据。"
        actions={
          <Segmented
            value={tab}
            onChange={(value) => setTab(value as typeof tab)}
            options={[
              { value: "terms", label: "学期", count: state.affairs.terms.length },
              { value: "venues", label: "场地", count: venues.length },
              { value: "periods", label: "节次", count: slots.length },
            ]}
          />
        }
      />

      {tab === "terms" && (
        <>
          <StatRow
            items={[
              { label: "学期总数", value: terms.length },
              { label: "当前学期", value: terms.find((item) => item.isCurrent)?.name ?? "-" },
              { label: "教学计划", value: state.affairs.teachingPlans.length },
              { label: "课表版本", value: Object.values(state.affairs.publishedVersions).reduce((total, value) => total + value, 0) },
            ]}
          />
          <div className="affairs-subhead">
            <h4><CalendarDays size={16} />学期管理</h4>
            {!readOnly && (
              <button className="ep-button" onClick={() => setTermDraft({
                id: crypto.randomUUID(),
                name: "",
                startDate: "2027-09-01",
                endDate: "2028-01-10",
                weeksCount: 18,
                isCurrent: false,
              })}><Plus size={15} />新建学期</button>
            )}
          </div>
          <div className="ep-tablewrap ep-academy-table affairs-table">
            <table>
              <thead><tr><th>名称</th><th>开始日期</th><th>结束日期</th><th>周数</th><th>当前学期</th><th>操作</th></tr></thead>
              <tbody>
                {terms.map((item) => (
                  <tr key={item.id}>
                    <td><b>{item.name}</b></td>
                    <td>{item.startDate}</td>
                    <td>{item.endDate}</td>
                    <td>{item.weeksCount} 周</td>
                    <td>{item.isCurrent ? <StatusTag status="正常" /> : "-"}</td>
                    <td>
                      <div className="ep-actions">
                        {!readOnly && !item.isCurrent && (
                          <button onClick={() => {
                            replaceAffairs({ ...state.affairs, terms: state.affairs.terms.map((term) => ({ ...term, isCurrent: term.id === item.id })) });
                            notify(`已切换当前学期为${item.name}`);
                          }}>设为当前</button>
                        )}
                        {!readOnly && <button onClick={() => setTermDraft({ ...item })}><Pencil size={13} />编辑</button>}
                        {!readOnly && (
                          <button onClick={() => {
                            if (state.affairs.teachingPlans.some((plan) => plan.termId === item.id)) return notify("该学期已有教学计划，无法删除");
                            replaceAffairs({ ...state.affairs, terms: state.affairs.terms.filter((term) => term.id !== item.id) });
                            notify("学期已删除");
                          }}><Trash2 size={13} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {terms.length === 0 && <EmptyLine>尚未配置学期。</EmptyLine>}
          </div>
        </>
      )}

      {tab === "venues" && (
        <>
          <div className="affairs-subhead">
            <h4><MapPin size={16} />场地管理</h4>
            {!readOnly && (
              <button className="ep-button" onClick={() => setVenueDraft({
                id: crypto.randomUUID(),
                name: "",
                type: "教室",
                capacity: 40,
              })}><Plus size={15} />新建场地</button>
            )}
          </div>
          <div className="ep-tablewrap ep-academy-table affairs-table">
            <table>
              <thead><tr><th>名称</th><th>类型</th><th>容量</th><th>已排课程</th><th>操作</th></tr></thead>
              <tbody>
                {venues.map((item) => {
                  const used = state.affairs.schedules.filter((schedule) => schedule.venueId === item.id).length;
                  return (
                    <tr key={item.id}>
                      <td><b>{item.name}</b></td>
                      <td><span className="ep-tag">{item.type}</span></td>
                      <td>{item.capacity} 人</td>
                      <td>{used} 门</td>
                      <td>
                        {!readOnly && (
                          <div className="ep-actions">
                            <button onClick={() => setVenueDraft({ ...item })}><Pencil size={13} />编辑</button>
                            <button onClick={() => {
                              if (used > 0) return notify("场地已被课表引用，无法删除");
                              replaceAffairs({ ...state.affairs, venues: venues.filter((venue) => venue.id !== item.id) });
                              notify("场地已删除");
                            }}><Trash2 size={13} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {venues.length === 0 && <EmptyLine>尚未配置场地。</EmptyLine>}
          </div>
        </>
      )}

      {tab === "periods" && (
        <>
          <div className="affairs-subhead">
            <h4><Clock3 size={16} />节次管理</h4>
            <div className="ep-actions">
              {!readOnly && <button className="ep-button secondary" onClick={() => setConfigs(defaultConfigs)}>恢复默认</button>}
              {!readOnly && (
                <button className="ep-button" disabled={!previewChanged} onClick={() => {
                  const usedIds = new Set(state.affairs.schedules.flatMap((schedule) => schedule.periodIds));
                  const removed = state.affairs.periodSlots.filter((slot) => usedIds.has(slot.id) && !preview.some((item) => item.id === slot.id));
                  if (removed.length > 0) return notify(`节次「${removed.map((slot) => slot.name).join("、")}」已被排课引用，请先清理相关课表`);
                  replaceAffairs({ ...state.affairs, periodSlots: preview });
                  notify("节次配置已保存，排课网格已同步");
                }}>保存配置</button>
              )}
            </div>
          </div>
          <div className="affairs-period-config">
            {(Object.keys(periodTypeLabels) as PeriodType[]).map((type) => (
              <article key={type}>
                <header>
                  <b>{periodTypeLabels[type]}</b>
                  <div className="affairs-period-count">
                    {[1, 2, 3, 4, 5].map((count) => (
                      <button
                        key={count}
                        type="button"
                        className={configs[type].count === count ? "is-active" : ""}
                        disabled={readOnly}
                        onClick={() => setConfigs({ ...configs, [type]: { ...configs[type], count } })}
                      >{count} 节</button>
                    ))}
                  </div>
                </header>
                <div className="ep-form-grid">
                  <Field label="开始时间">
                    <input type="time" disabled={readOnly} value={configs[type].start} onChange={(event) => setConfigs({ ...configs, [type]: { ...configs[type], start: event.target.value } })} />
                  </Field>
                  <Field label="节次时长（分钟）">
                    <input type="number" min={5} disabled={readOnly} value={configs[type].duration} onChange={(event) => setConfigs({ ...configs, [type]: { ...configs[type], duration: Number(event.target.value) || 0 } })} />
                  </Field>
                  <Field label="课间时长（分钟）">
                    <input type="number" min={0} disabled={readOnly} value={configs[type].gap} onChange={(event) => setConfigs({ ...configs, [type]: { ...configs[type], gap: Number(event.target.value) || 0 } })} />
                  </Field>
                </div>
              </article>
            ))}
          </div>
          <div className="ep-tablewrap ep-academy-table affairs-table">
            <table>
              <thead><tr><th>节次</th><th>时段</th><th>时间</th></tr></thead>
              <tbody>
                {preview.map((slot) => (
                  <tr key={slot.id}>
                    <td><b>{slot.name}</b></td>
                    <td>{periodTypeLabels[slot.type]}</td>
                    <td>{slot.startTime}-{slot.endTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {previewChanged && (
            <p className="affairs-note">修改参数会调整节次时间并保留已有节次 ID；减少或删除节次前请先确认相关课表。</p>
          )}
        </>
      )}

      {termDraft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{state.affairs.terms.some((item) => item.id === termDraft.id) ? "编辑学期" : "新建学期"}</h3>
            <button onClick={() => setTermDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="学期名称"><input value={termDraft.name} onChange={(event) => setTermDraft({ ...termDraft, name: event.target.value })} placeholder="如：2027 第一学期" /></Field>
            <Field label="周数"><input type="number" min={1} value={termDraft.weeksCount} onChange={(event) => setTermDraft({ ...termDraft, weeksCount: Number(event.target.value) || 1 })} /></Field>
            <Field label="开始日期"><input type="date" value={termDraft.startDate} onChange={(event) => setTermDraft({ ...termDraft, startDate: event.target.value })} /></Field>
            <Field label="结束日期"><input type="date" value={termDraft.endDate} onChange={(event) => setTermDraft({ ...termDraft, endDate: event.target.value })} /></Field>
            <Field label="当前学期">
              <select value={termDraft.isCurrent ? "是" : "否"} onChange={(event) => setTermDraft({ ...termDraft, isCurrent: event.target.value === "是" })}>
                <option>否</option><option>是</option>
              </select>
            </Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={saveTerm}>保存</button>
            <button className="ep-button secondary" onClick={() => setTermDraft(null)}>取消</button>
          </div>
        </div>
      )}

      {venueDraft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{venues.some((item) => item.id === venueDraft.id) ? "编辑场地" : "新建场地"}</h3>
            <button onClick={() => setVenueDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="场地名称"><input value={venueDraft.name} onChange={(event) => setVenueDraft({ ...venueDraft, name: event.target.value })} /></Field>
            <Field label="类型">
              <select value={venueDraft.type} onChange={(event) => setVenueDraft({ ...venueDraft, type: event.target.value as Venue["type"] })}>
                <option>教室</option><option>机房</option><option>实验室</option><option>实训室</option><option>校外基地</option><option>其他</option>
              </select>
            </Field>
            <Field label="容量（人）"><input type="number" min={1} value={venueDraft.capacity} onChange={(event) => setVenueDraft({ ...venueDraft, capacity: Number(event.target.value) || 0 })} /></Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={saveVenue}>保存</button>
            <button className="ep-button secondary" onClick={() => setVenueDraft(null)}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}
