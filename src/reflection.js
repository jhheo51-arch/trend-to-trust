const reflection = document.querySelector("#reflection");
reflection.addEventListener("submit", event => {
  event.preventDefault();
  const { expense, amount, reason } = reflection.elements;
  for (const field of [expense, reason]) {
    if (!field.value.trim()) {
      field.setCustomValidity("공백 이외의 내용을 입력하세요.");
      field.reportValidity();
      return;
    }
  }
  const lines = ["한 달의 이유", "", "지출: " + expense.value.trim()];
  if (amount.value) lines.push("금액: " + amount.value + "원");
  lines.push("그날의 이유:", reason.value.trim(), "");
  const file = new Blob(["\uFEFF", lines.join("\r\n")], {type: "text/plain;charset=utf-8"});
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "한-달의-이유-회고.txt";
  document.body.append(link);
  link.click();
  reflection.dispatchEvent(new Event("reflection-download"));
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  reflection.querySelector('[role="status"]').textContent = "회고 파일 내려받기를 요청했습니다.";
});
reflection.addEventListener("input", event => {
  event.target.setCustomValidity("");
  reflection.querySelector('[role="status"]').textContent = "";
});
