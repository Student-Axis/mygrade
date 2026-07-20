/**
 * Clipboard API를 지원하지 않거나 권한 요청이 거부된 Safari/iPadOS에서도
 * 사용할 수 있도록 구형 복사 방식을 함께 제공한다.
 */
export async function copyPlainText(value: string) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // iPadOS Safari에서는 clipboard 객체가 있어도 권한/포커스 상태에 따라
      // writeText가 NotAllowedError로 실패할 수 있다. 아래 대체 방식을 시도한다.
    }
  }

  const textArea = document.createElement("textarea");
  textArea.value = value;
  textArea.setAttribute("readonly", "");
  textArea.setAttribute("aria-hidden", "true");
  textArea.style.position = "fixed";
  textArea.style.top = "0";
  textArea.style.left = "0";
  textArea.style.width = "1px";
  textArea.style.height = "1px";
  textArea.style.opacity = "0";
  textArea.style.fontSize = "16px";

  const previouslyFocused = document.activeElement as HTMLElement | null;
  document.body.appendChild(textArea);
  textArea.focus({ preventScroll: true });
  textArea.select();
  textArea.setSelectionRange(0, textArea.value.length);

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textArea.remove();
    previouslyFocused?.focus?.({ preventScroll: true });
  }
}
