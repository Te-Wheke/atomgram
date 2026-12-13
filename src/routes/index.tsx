import { createFileRoute } from "@tanstack/react-router";
import { AtomGram } from "@/components/atom/AtomGram";

export const Route = createFileRoute("/")({
  component: AtomGram,
});
