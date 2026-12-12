"use client";
import { useEffect, useState } from "react";
import { Segmented } from "@/components/ui/primitives";
import { DayView } from "@/components/calendar/DayView";
import { WeekView } from "@/components/calendar/WeekView";
import { MonthView } from "@/components/calendar/MonthView";
import { YearView } from "@/components/calendar/YearView";

type View = "day" | "week" | "month" | "year";

export default function SchedulePage() {
  const [view, setView] = useState<View>("day");
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("view") as View | null;
    if (v && ["day", "week", "month", "year"].includes(v)) setView(v);
  }, []);
  return (
    <div className="space-y-4">
      <h1 className="hud-title text-2xl text-white">Schedule</h1>
      <Segmented value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} />
      {view === "day" && <DayView />}
      {view === "week" && <WeekView />}
      {view === "month" && <MonthView />}
      {view === "year" && <YearView />}
    </div>
  );
}
