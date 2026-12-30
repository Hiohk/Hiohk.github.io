import { getNotes } from "../../data/notes";
import { cover } from "../../cover";
import type { APIRoute, InferGetStaticPropsType } from "astro";

export async function getStaticPaths() {
  return (await getNotes()).map(({ slug, date, tags, title }) => ({
    params: { slug },
    props: { date, tags, title },
  }));
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({
  props,
}) => cover(props.title, `${props.date}    ${props.tags}`, true);
