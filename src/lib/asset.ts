/**
 * 静态资源地址统一派生。
 *
 * 构建产物必须能整体拷贝到任意部署路径（根目录或 /xxx/ 子目录），
 * 因此 public 下的资源不允许手写 "/" 开头的绝对地址。
 * 所有运行时拼接的资源地址统一经由此函数，从构建时注入的 base 派生。
 */

const BASE = import.meta.env.BASE_URL;

export function asset(path: string): string {
  return `${BASE.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}
