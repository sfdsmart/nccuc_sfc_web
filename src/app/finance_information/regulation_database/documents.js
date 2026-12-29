export const linkKinds = {
  official: "官方文件",
};

export function documentTitle(link, index, count) {
  const number = count > 1 ? " " + (index + 1) : "";
  return linkKinds[link.kind] + number + (link.label ? " · " + link.label : "");
}
