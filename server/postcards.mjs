export const publicPage =
  "SELECT id,name,message,stamp,created FROM cards WHERE published IS NOT NULL AND id < ? ORDER BY id DESC LIMIT 13";
export const insertCard =
  "INSERT INTO cards(name,message,stamp,created) VALUES(?,?,?,?)";
export function validate(data) {
  const { name = "", message, stamp } = data ?? {};
  if (
    typeof name !== "string" ||
    typeof message !== "string" ||
    !message.trim() ||
    [...message].length > 200 ||
    [...name].length > 24 ||
    !Number.isInteger(stamp) ||
    stamp < 0 ||
    stamp > 2
  )
    return null;
  return [name.trim() || "匿名", message.trim(), stamp];
}
