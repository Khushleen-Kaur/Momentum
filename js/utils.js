window.MomentumUtils = {
  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
  },
  uid(prefix = "") {
    const id = crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return prefix ? `${prefix}-${id}` : id;
  },
  localDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  },
  parseLocalDate(value) {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  },
  addDays(date, amount) {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + amount);
    return copy;
  },
  startOfWeek(date, monday = true) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    const day = copy.getDay();
    const diff = monday ? (day === 0 ? -6 : 1 - day) : -day;
    copy.setDate(copy.getDate() + diff);
    return copy;
  },
  formatDate(value, options = { month: "short", day: "numeric" }) {
    const date = typeof value === "string" ? this.parseLocalDate(value) : value;
    return date ? new Intl.DateTimeFormat(undefined, options).format(date) : "";
  },
  greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning!";
    if (hour < 18) return "Good afternoon!";
    if (hour < 22) return "Good evening!";
    return "Good night!";
  },
  deadlineLabel(task) {
    if (!task.deadline) return "No deadline";
    const today = this.parseLocalDate(this.localDate());
    const deadline = this.parseLocalDate(task.deadline);
    const diff = Math.round((deadline - today) / 86400000);
    if (task.completed) return `Completed ${task.completedAt ? this.formatDate(this.parseLocalDate(task.completedAt.slice(0, 10))) : ""}`.trim();
    if (diff < 0) return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"} overdue`;
    if (diff === 0) return "Due today";
    if (diff === 1) return "Due tomorrow";
    return `Due in ${diff} days`;
  },
  deadlineKind(task) {
    if (!task.deadline) return "none";
    if (task.completed) return "completed";
    const today = this.localDate();
    if (task.deadline < today) return "overdue";
    if (task.deadline === today) return "today";
    return "upcoming";
  },
  animateCounter(element, target, duration = 500) {
    if (!element) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.textContent = target;
      return;
    }
    const start = performance.now();
    const from = Number(element.textContent) || 0;
    const tick = now => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = Math.round(from + (target - from) * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
};
