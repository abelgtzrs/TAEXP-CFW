import { useEffect, useMemo, useState } from "react";
import {
  Battery,
  Chrome,
  Flower,
  Globe,
  Laptop,
  Leaf,
  Monitor,
  Moon,
  Server,
  Smartphone,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Wifi,
  WifiOff,
} from "lucide-react";
import Widget from "../ui/Widget";

const AnalogClock = ({ time }) => {
  const seconds = time.getSeconds();
  const minutes = time.getMinutes();
  const hands = [
    { y2: 28, width: 3.5, color: "var(--color-text-main)", deg: (time.getHours() % 12) * 30 + minutes * 0.5 },
    { y2: 17, width: 2.5, color: "var(--color-text-main)", deg: minutes * 6 + seconds * 0.1 },
    { y2: 14, width: 1.25, color: "var(--color-primary)", deg: seconds * 6 },
  ];

  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.25" />
      {[...Array(12)].map((_, i) => (
        <line
          key={i}
          x1="50"
          y1="8"
          x2="50"
          y2={i % 3 === 0 ? 15 : 12}
          stroke="var(--color-text-secondary)"
          strokeWidth={i % 3 === 0 ? 2 : 1}
          opacity={i % 3 === 0 ? 1 : 0.5}
          transform={`rotate(${i * 30} 50 50)`}
        />
      ))}
      {hands.map(({ y2, width, color, deg }) => (
        <line
          key={y2}
          x1="50"
          y1="50"
          x2="50"
          y2={y2}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="3" fill="var(--color-primary)" />
    </svg>
  );
};

const Sparkline = ({ values }) => {
  if (!values.length) return <div className="h-7 w-full" />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(max - min, 1);
  const points = values
    .map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${96 - ((v - min) / range) * 92}`)
    .join(" ");

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polyline
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

const Section = ({ title, children }) => (
  <section className="min-w-0">
    <h4 className="mb-1.5 text-xs font-medium text-text-main">{title}</h4>
    {children}
  </section>
);

const Row = ({ icon, label, children }) => {
  const Icon = icon;
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
      <span className="flex items-center gap-2 text-text-secondary">
        {Icon && <Icon size={13} strokeWidth={1.75} aria-hidden="true" />}
        {label}
      </span>
      <span className="truncate tabular-nums text-text-main">{children}</span>
    </div>
  );
};

const Tile = ({ label, children }) => (
  <div className="dash-tile min-w-0">
    <div className="text-[11px] text-text-secondary">{label}</div>
    <div className="dash-value mt-0.5 truncate text-xs">{children}</div>
  </div>
);

const ProgressRow = ({ label, value }) => (
  <div className="py-1.5">
    <div className="flex justify-between text-xs">
      <span className="text-text-secondary">{label}</span>
      <span className="tabular-nums text-text-main">{value}%</span>
    </div>
    <div className="dash-meter mt-1.5" aria-hidden="true">
      <span style={{ width: `${value}%` }} />
    </div>
  </div>
);

const BinaryClockRow = ({ label, value, bits = 6 }) => (
  <Row label={label}>
    <span className="flex items-center gap-1">
      {value
        .toString(2)
        .padStart(bits, "0")
        .split("")
        .map((bit, i) => (
          <span key={i} className={`h-2.5 w-2.5 rounded-sm ${bit === "1" ? "bg-primary" : "bg-white/[0.08]"}`} />
        ))}
      <span className="w-6 text-right">{value}</span>
    </span>
  </Row>
);

const ClockWidget = () => {
  const [time, setTime] = useState(new Date());
  const [uptime, setUptime] = useState(0);
  const [perf, setPerf] = useState({ memory: 48, fps: 60 });
  const [latency, setLatency] = useState(28);
  const [perfHistory, setPerfHistory] = useState({ memory: [], fps: [], latency: [] });
  const [networkStatus, setNetworkStatus] = useState(navigator.onLine ? "online" : "offline");

  useEffect(() => {
    const timerId = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    const uptimeTimer = setInterval(() => setUptime((prev) => prev + 1), 1000);
    return () => clearInterval(uptimeTimer);
  }, []);

  useEffect(() => {
    const performanceTimer = setInterval(() => {
      const nextMemory = Math.floor(Math.random() * 22) + 40;
      const nextFps = Math.floor(Math.random() * 12) + 54;
      const nextLatency = Math.floor(Math.random() * 55) + 15;
      setPerf({ memory: nextMemory, fps: nextFps });
      setLatency(nextLatency);
      setPerfHistory((prev) => ({
        memory: [...prev.memory.slice(-35), nextMemory],
        fps: [...prev.fps.slice(-35), nextFps],
        latency: [...prev.latency.slice(-35), nextLatency],
      }));
    }, 2000);

    const updateNetworkStatus = () => setNetworkStatus(navigator.onLine ? "online" : "offline");
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);

    return () => {
      clearInterval(performanceTimer);
      window.removeEventListener("online", updateNetworkStatus);
      window.removeEventListener("offline", updateNetworkStatus);
    };
  }, []);

  const getDayOfYear = (date) => {
    const start = new Date(date.getFullYear(), 0, 0);
    return Math.floor((date - start) / (1000 * 60 * 60 * 24));
  };

  const getWeekOfYear = (date) => {
    const start = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date - start) / (24 * 60 * 60 * 1000));
    return Math.ceil(days / 7);
  };

  const formatUptime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const getMoonPhase = (date) => {
    const cycles = 29.530588853;
    const known = new Date(2000, 0, 6);
    const days = (date - known) / (1000 * 60 * 60 * 24);
    const phase = (days % cycles) / cycles;
    if (phase < 0.125) return "New";
    if (phase < 0.25) return "Waxing Crescent";
    if (phase < 0.375) return "First Quarter";
    if (phase < 0.5) return "Waxing Gibbous";
    if (phase < 0.625) return "Full";
    if (phase < 0.75) return "Waning Gibbous";
    if (phase < 0.875) return "Last Quarter";
    return "Waning Crescent";
  };

  const getSeason = (date) => {
    const month = date.getMonth();
    if (month >= 2 && month <= 4) return { icon: Flower, name: "Spring" };
    if (month >= 5 && month <= 7) return { icon: Sun, name: "Summer" };
    if (month >= 8 && month <= 10) return { icon: Leaf, name: "Autumn" };
    return { icon: Snowflake, name: "Winter" };
  };

  const getTimeUntilNextHour = (date) => {
    const minutes = 59 - date.getMinutes();
    const seconds = 59 - date.getSeconds();
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const getConnectionType = () => {
    if ("connection" in navigator) {
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      return connection?.effectiveType || "unknown";
    }
    return "ethernet";
  };

  const getDaysUntilNewYear = (date) => {
    const endOfYear = new Date(date.getFullYear() + 1, 0, 1);
    return Math.ceil((endOfYear - date) / (1000 * 60 * 60 * 24));
  };

  const getWeekProgress = (date) => {
    const currentMinutes = date.getDay() * 24 * 60 + date.getHours() * 60 + date.getMinutes();
    return Math.round((currentMinutes / (7 * 24 * 60)) * 100);
  };

  const getYearProgress = (date) => {
    const start = new Date(date.getFullYear(), 0, 1);
    const end = new Date(date.getFullYear() + 1, 0, 1);
    return Math.round(((date - start) / (end - start)) * 100);
  };

  const getSunInfo = (date) => {
    const dayOfYear = getDayOfYear(date);
    const sunriseHour = Math.round(6 + 2 * Math.sin((dayOfYear / 365) * 2 * Math.PI));
    const sunsetHour = Math.round(18 + 2 * Math.sin((dayOfYear / 365) * 2 * Math.PI));
    const sunriseMinutes = Math.floor((dayOfYear * 7) % 60);
    const sunsetMinutes = Math.floor((dayOfYear * 11) % 60);
    return {
      sunrise: `${sunriseHour.toString().padStart(2, "0")}:${sunriseMinutes.toString().padStart(2, "0")}`,
      sunset: `${sunsetHour.toString().padStart(2, "0")}:${sunsetMinutes.toString().padStart(2, "0")}`,
    };
  };

  const getBrowserInfo = () => {
    const ua = navigator.userAgent;
    if (ua.includes("Edg")) return { icon: Globe, text: "Edge" };
    if (ua.includes("Firefox")) return { icon: Globe, text: "Firefox" };
    if (ua.includes("Chrome")) return { icon: Chrome, text: "Chromium" };
    if (ua.includes("Safari")) return { icon: Globe, text: "Safari" };
    return { icon: Globe, text: "Browser" };
  };

  const getDeviceInfo = () => {
    const platform = navigator.platform;
    if (platform.includes("Win")) return { icon: Monitor, text: "Windows" };
    if (platform.includes("Mac")) return { icon: Laptop, text: "macOS" };
    if (platform.includes("Linux")) return { icon: Server, text: "Linux" };
    if (platform.includes("iPhone") || platform.includes("iPad")) return { icon: Smartphone, text: "iOS" };
    if (platform.includes("Android")) return { icon: Smartphone, text: "Android" };
    return { icon: Monitor, text: "Device" };
  };

  const getBatteryInfo = () => ("getBattery" in navigator ? "Battery API" : "AC Power");

  const getMonthProgress = (date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    return Math.round(((date - start) / (end - start)) * 100);
  };

  const getDayProgress = (date) => {
    const mins = date.getHours() * 60 + date.getMinutes();
    return Math.round((mins / (24 * 60)) * 100);
  };

  const getQuarter = (date) => Math.floor(date.getMonth() / 3) + 1;

  const zoneTime = (timeZone) =>
    time.toLocaleTimeString("en-US", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

  const timezone = useMemo(() => {
    const parts = time.toLocaleTimeString("en-US", { timeZoneName: "short" }).split(" ");
    return parts[2] || parts.pop() || "";
  }, [time]);

  const season = getSeason(time);
  const browser = getBrowserInfo();
  const device = getDeviceInfo();
  const weekProgress = getWeekProgress(time);
  const yearProgress = getYearProgress(time);
  const monthProgress = getMonthProgress(time);
  const dayProgress = getDayProgress(time);
  const sun = getSunInfo(time);
  const hexTime = [time.getHours(), time.getMinutes(), time.getSeconds()]
    .map((n) => n.toString(16).padStart(2, "0").toUpperCase())
    .join(":");
  const timeMatrix = [
    { label: "Local", tz: undefined },
    { label: "UTC", tz: "UTC" },
    { label: "London", tz: "Europe/London" },
    { label: "New York", tz: "America/New_York" },
    { label: "Mexico", tz: "America/Mexico_City" },
    { label: "Tokyo", tz: "Asia/Tokyo" },
  ];

  return (
    <Widget title="Temporal Ops Console" className="h-full" variant="plain" padding="p-4">
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <AnalogClock time={time} />
          <div className="min-w-0">
            <div className="text-3xl font-semibold leading-none tracking-tight tabular-nums text-text-main">
              {zoneTime(undefined)}
            </div>
            <div className="mt-2 text-xs text-text-secondary">
              {time.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </div>
          </div>
        </div>

        <div className="clock-grid">
          <Section title="Time zones">
            <div className="dash-rows">
              {timeMatrix.map((row) => (
                <Row key={row.label} label={row.label}>
                  {zoneTime(row.tz)}
                </Row>
              ))}
            </div>
          </Section>
          <Section title="Progress">
            <ProgressRow label="Day" value={dayProgress} />
            <ProgressRow label="Week" value={weekProgress} />
            <ProgressRow label="Month" value={monthProgress} />
            <ProgressRow label="Year" value={yearProgress} />
          </Section>
        </div>

        <div className="clock-tiles">
          <Tile label="Day of year">{getDayOfYear(time)}</Tile>
          <Tile label="Week">{getWeekOfYear(time)}</Tile>
          <Tile label="Month">{time.toLocaleDateString("en-US", { month: "short" })}</Tile>
          <Tile label="Quarter">Q{getQuarter(time)}</Tile>
          <Tile label="ISO date">{time.toISOString().slice(0, 10)}</Tile>
          <Tile label="Unix">{Math.floor(time.getTime() / 1000)}</Tile>
          <Tile label="Zone">{timezone}</Tile>
          <Tile label="Next hour">{getTimeUntilNextHour(time)}</Tile>
          <Tile label="To new year">{getDaysUntilNewYear(time)}d</Tile>
          <Tile label="Memory">{perf.memory} MB</Tile>
          <Tile label="FPS">{perf.fps}</Tile>
          <Tile label="Latency">{latency} ms</Tile>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            ["FPS", perfHistory.fps],
            ["Memory", perfHistory.memory],
            ["Latency", perfHistory.latency],
          ].map(([label, values]) => (
            <div key={label} className="min-w-0">
              <div className="mb-1 text-[11px] text-text-secondary">{label} trend</div>
              <Sparkline values={values} />
            </div>
          ))}
        </div>

        <div className="clock-grid">
          <Section title="Astronomy">
            <div className="dash-rows">
              <Row icon={Sunrise} label="Sunrise">
                {sun.sunrise}
              </Row>
              <Row icon={Sunset} label="Sunset">
                {sun.sunset}
              </Row>
              <Row icon={Moon} label="Moon">
                {getMoonPhase(time)}
              </Row>
              <Row icon={season.icon} label="Season">
                {season.name}
              </Row>
            </div>
          </Section>
          <Section title="System">
            <div className="dash-rows">
              <Row icon={device.icon} label="Device">
                {device.text}
              </Row>
              <Row icon={browser.icon} label="Browser">
                {browser.text}
              </Row>
              <Row icon={Battery} label="Power">
                {getBatteryInfo()}
              </Row>
              <Row icon={networkStatus === "online" ? Wifi : WifiOff} label="Network">
                {networkStatus === "online" ? `Online, ${getConnectionType()}` : "Offline"}
              </Row>
            </div>
          </Section>
        </div>

        <Section title="Encoded time">
          <div className="dash-rows">
            <Row label="Hex">{hexTime}</Row>
            <BinaryClockRow label="Hours" value={time.getHours()} bits={5} />
            <BinaryClockRow label="Minutes" value={time.getMinutes()} />
            <BinaryClockRow label="Seconds" value={time.getSeconds()} />
          </div>
        </Section>

        <div className="border-t border-white/[0.06] pt-3">
          <p className="dashboard-meta tabular-nums">
            <span>API online</span>
            <span>WS connected</span>
            <span>Uptime {formatUptime(uptime)}</span>
          </p>
        </div>
      </div>
    </Widget>
  );
};

export default ClockWidget;
