window.MomentumState = (() => {
  let data = MomentumStorage.load();
  let activeRoute = "dashboard";
  let taskFilters = { search: "", status: "all", priority: "all", domain: "all", deadline: "all", sort: "deadlineAsc", group: "status", view: "list" };
  let calendarDate = new Date();
  let listeners = [];

  function getData() { return data; }
  function getRoute() { return activeRoute; }
  function setRoute(route) { activeRoute = route; emit(); }
  function getFilters() { return { ...taskFilters }; }
  function setFilters(next) { taskFilters = { ...taskFilters, ...next }; }
  function getCalendarDate() { return calendarDate; }
  function setCalendarDate(date) { calendarDate = new Date(date); }

  function emit() {
    listeners.forEach(listener => listener(data));
  }
  function subscribe(listener) {
    listeners.push(listener);
    return () => { listeners = listeners.filter(item => item !== listener); };
  }
  function save() {
    MomentumStorage.save(data);
  }
  function replace(nextData) {
    data = MomentumStorage.normalize(nextData);
    save();
    emit();
  }

  return { getData, getRoute, setRoute, getFilters, setFilters, getCalendarDate, setCalendarDate, subscribe, save, replace };
})();
