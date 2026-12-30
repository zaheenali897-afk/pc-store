import Image from "next/image";
import { mediaUrl } from "@/lib/site";

/** A small product picture in the same light as the product cards. The name is always beside it, so it has no text of its own. */
export function Thumb({ id, className = "w-20" }: { id?: string | null; className?: string }) {
  return <div className={`studio relative aspect-4/3 shrink-0 ${className}`}>{id && <Image src={mediaUrl(id)} alt="" fill sizes="11rem" className="object-contain p-1.5" />}</div>;
}
