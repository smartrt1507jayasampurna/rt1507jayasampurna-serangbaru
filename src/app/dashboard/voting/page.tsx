import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import VotingView from "@/components/views/VotingView";

export default async function VotingPage() {
  await getServerSession(authOptions);

  return <VotingView />;
}
