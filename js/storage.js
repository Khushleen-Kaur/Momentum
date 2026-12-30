window.MomentumStorage = (() => {
  const KEY = "momentum_data_v1";

  function defaultDomains() {
    return [
      { id: "web-development", name: "Web Development", color: "#397D65", icon: "code" },
      { id: "dsa", name: "DSA", color: "#D99A35", icon: "brackets" },
      { id: "gsoc", name: "GSoC", color: "#65A584", icon: "rocket" },
      { id: "college", name: "College", color: "#6879A8", icon: "school" },
      { id: "ai-ml", name: "AI/ML", color: "#9A7BC1", icon: "brain" },
      { id: "projects", name: "Projects", color: "#A8C9B5", icon: "folder" },
      { id: "personal", name: "Personal", color: "#E8B86D", icon: "person" }
    ];
  }

  function defaults() {
    return {
      version: 1,
      tasks: [],
      domains: defaultDomains(),
      settings: {
        theme: "system",
        colorTheme: "peach",
        startOfWeek: "monday",
        defaultPriority: "Medium",
        defaultDomainId: "personal",
        sidebarCollapsed: false,
        showCompletedTasks: true
      },
      calendarLabels: {},
      activity: {},
      achievements: []
    };
  }

  function normalize(raw) {
    const base = defaults();
    if (!raw || typeof raw !== "object") return base;
    const domains = Array.isArray(raw.domains) && raw.domains.length
      ? raw.domains.filter(d => d && d.id && d.name).map(d => ({
          id: String(d.id),
          name: String(d.name),
          color: /^#[0-9A-F]{6}$/i.test(d.color) ? d.color : "#397D65",
          icon: String(d.icon || "folder")
        }))
      : base.domains;
    const tasks = Array.isArray(raw.tasks) ? raw.tasks.map(t => ({
      id: String(t.id || MomentumUtils.uid()),
      title: String(t.title || "").slice(0, 200),
      description: String(t.description || "").slice(0, 2000),
      domainId: String(t.domainId || base.settings.defaultDomainId),
      priority: ["High", "Medium", "Low"].includes(t.priority) ? t.priority : "Medium",
      deadline: typeof t.deadline === "string" ? t.deadline : "",
      deadlineTime: typeof t.deadlineTime === "string" ? t.deadlineTime : "",
      completed: Boolean(t.completed),
      createdAt: typeof t.createdAt === "string" ? t.createdAt : new Date().toISOString(),
      updatedAt: typeof t.updatedAt === "string" ? t.updatedAt : new Date().toISOString(),
      completedAt: typeof t.completedAt === "string" ? t.completedAt : null,
      activityRecordedOn: typeof t.activityRecordedOn === "string" ? t.activityRecordedOn : null,
      subtasks: Array.isArray(t.subtasks) ? t.subtasks.map(s => ({
        id: String(s.id || MomentumUtils.uid("subtask")),
        title: String(s.title || "").slice(0, 200),
        completed: Boolean(s.completed)
      })) : []
    })).filter(t => t.title) : [];
    const activity = raw.activity && typeof raw.activity === "object" ? raw.activity : {};
    const validCalendarLabels = new Set(["highly-productive", "productive", "average", "less-productive", "not-productive", "rest-day"]);
    const calendarLabels = raw.calendarLabels && typeof raw.calendarLabels === "object" && !Array.isArray(raw.calendarLabels)
      ? Object.fromEntries(Object.entries(raw.calendarLabels).filter(([date, label]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(date) && validCalendarLabels.has(label)))
      : {};
    const settings = { ...base.settings, ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}) };
    if (!["peach", "ocean", "lavender", "rose"].includes(settings.colorTheme)) settings.colorTheme = "peach";
    if (!["light", "dark", "system"].includes(settings.theme)) settings.theme = "system";
    settings.showCompletedTasks = settings.showCompletedTasks !== false;
    return {
      version: 1,
      tasks,
      domains,
      settings,
      calendarLabels,
      activity,
      achievements: Array.isArray(raw.achievements) ? raw.achievements : []
    };
  }

  function load() {
    try {
      let stored = localStorage.getItem(KEY);
      return normalize(stored ? JSON.parse(stored) : defaults());
    } catch (error) {
      console.error("Could not load Momentum data:", error);
      return defaults();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error("Could not save Momentum data:", error);
      if (window.MomentumNotifications) {
        MomentumNotifications.show("Changes could not be saved.", "error");
      }
      return false;
    }
  }

  return { KEY, load, save, normalize, defaults };
})();
