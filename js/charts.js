window.MomentumCharts = (() => {
  function barChart(container, values, labels) {
    const max = Math.max(...values, 1);
    container.innerHTML = `<div class="bar-chart" role="img" aria-label="Weekly completed tasks">
      ${values.map((value,index) => `<div class="bar-column" title="${labels[index]}: ${value} task${value===1?"":"s"}">
        <div class="bar-value">${value}</div>
        <div class="bar-track"><span style="height:${max ? value/max*100 : 0}%"></span></div>
        <span class="bar-label">${labels[index]}</span>
      </div>`).join("")}
    </div>`;
  }

  function donutChart(container, segments) {
    const total = segments.reduce((sum, segment) => sum + segment.value, 0);
    let offset = 0;
    const circles = segments.map(segment => {
      const percent = total ? segment.value / total : 0;
      const dash = `${percent * 100} ${100 - percent * 100}`;
      const circle = `<circle cx="80" cy="80" r="58" pathLength="100" style="stroke:${segment.color};stroke-dasharray:${dash};stroke-dashoffset:${-offset * 100}"></circle>`;
      offset += percent;
      return circle;
    }).join("");
    container.innerHTML = `
      <div class="donut-wrap">
        <svg class="donut-chart" viewBox="0 0 160 160" aria-label="Domain distribution">
          <circle class="donut-base" cx="80" cy="80" r="58" pathLength="100"></circle>${circles}
        </svg>
        <div class="donut-center"><strong>${total}</strong><span>tasks</span></div>
      </div>
      <div class="chart-legend">${segments.map(segment => `<div><i style="background:${segment.color}"></i><span>${MomentumUtils.escape(segment.label)}</span><strong>${segment.value}</strong></div>`).join("")}</div>`;
  }

  function lineChart(container, values, labels) {
    const width = 680, height = 220, pad = 24;
    const max = Math.max(...values, 1);
    const points = values.map((value,index) => {
      const x = values.length === 1 ? width/2 : pad + index * (width-pad*2)/(values.length-1);
      const y = height-pad - value/max*(height-pad*2);
      return [x,y];
    });
    const polyline = points.map(point => point.join(",")).join(" ");
    const area = points.length ? `M ${points[0][0]} ${height-pad} L ${points.map(point=>point.join(" ")).join(" L ")} L ${points.at(-1)[0]} ${height-pad} Z` : "";
    container.innerHTML = `<svg class="line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Completion trend">
      <defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity=".22"/><stop offset="1" stop-color="var(--primary)" stop-opacity=".02"/></linearGradient></defs>
      <path d="${area}" fill="url(#trendFill)" stroke="none"/>
      <polyline points="${polyline}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${points.map((point,index)=>`<circle cx="${point[0]}" cy="${point[1]}" r="4" fill="var(--card)" stroke="var(--primary)" stroke-width="2"><title>${labels[index]}: ${values[index]} completed</title></circle>`).join("")}
    </svg>
    <div class="line-labels">${labels.map(label=>`<span>${label}</span>`).join("")}</div>`;
  }

  return { barChart, donutChart, lineChart };
})();
