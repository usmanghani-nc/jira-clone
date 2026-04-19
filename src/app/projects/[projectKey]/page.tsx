import { redirect } from "next/navigation";

type Props = { params: { projectKey: string } };

export default function ProjectIndexPage({ params }: Props) {
  redirect(`/projects/${params.projectKey.toUpperCase()}/board`);
}
