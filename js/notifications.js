window.MomentumNotifications = (() => {
  function show(message, type = "success") {
    const region = document.getElementById("toastRegion");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    region.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 180);
    }, 2800);
  }

  function celebrateConfetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.getElementById("celebrationLayer");
    const colors = ["#397D65", "#A8C9B5", "#E8B86D", "#65A584", "#D99A35"];
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * .35}s`;
      piece.style.animationDuration = `${1.45 + Math.random() * .7}s`;
      piece.style.transform = `rotate(${Math.random() * 180}deg)`;
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 2300);
    }
  }

  function showMilestone(days) {
    const layer = document.getElementById("celebrationLayer");
    const badge = document.createElement("div");
    badge.className = "milestone-badge";
    badge.textContent = `🔥 ${days}-day streak milestone!`;
    layer.appendChild(badge);
    celebrateConfetti();
    setTimeout(() => badge.remove(), 2300);
  }

  return { show, celebrateConfetti, showMilestone };
})();
