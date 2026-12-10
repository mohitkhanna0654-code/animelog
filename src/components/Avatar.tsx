import { hueOf } from "@/lib/utils";

export default function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="av" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} referrerPolicy="no-referrer" />
  ) : (
    <span className="av" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.42, ["--h" as string]: hueOf(name) }}>
      {(name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}
