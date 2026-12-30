import { cover } from "../cover";
import { profile } from "../data/profile";

export const GET = () =>
  cover(profile.focus, "作品  /  文章  /  生活碎片", false);
