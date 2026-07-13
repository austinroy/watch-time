import type { MediaSummary } from "@watch-time/contracts";
import { Link } from "react-router";

export function MediaGrid({ items, empty = "Nothing here yet." }: { items: MediaSummary[]; empty?: string }) {
  if (items.length === 0) return <div className="empty-state"><span className="material-symbols-outlined">movie</span><p>{empty}</p></div>;
  return <div className="media-grid">{items.map((item) => (
    <Link className="media-tile" key={item.id} to={item.mediaType === "series" ? `/series/${item.id}` : `/media/${item.id}`}>
      <div className="media-tile-poster">{item.posterPath ? <img src={`https://image.tmdb.org/t/p/w342${item.posterPath}`} alt="" /> : <span className="material-symbols-outlined">movie</span>}</div>
      <div><h3>{item.title}</h3><p>{item.mediaType} {item.releaseYear ? `• ${item.releaseYear}` : ""}</p></div>
    </Link>
  ))}</div>;
}
