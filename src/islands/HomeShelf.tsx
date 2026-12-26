import { BOOKS, BOOK_TAGS } from "~/constants/book";
import { Shelf3D } from "~/components/three/Shelf3D";
import { island } from "./island";

/** The home page's 3D shelf, whose labels link to each book. */
export function HomeShelf() {
  return <Shelf3D mode="link" books={BOOKS} tags={BOOK_TAGS} />;
}

export const HomeShelfIsland = island("HomeShelf", HomeShelf);
