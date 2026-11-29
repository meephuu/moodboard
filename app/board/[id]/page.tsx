import { Suspense } from "react";
import { BoardScreen } from "@/components/canvas/BoardScreen";

export default function BoardPage({ params }: PageProps<"/board/[id]">) {
  return <Suspense fallback={null}>{params.then(({ id }) => <BoardScreen id={id} />)}</Suspense>;
}
