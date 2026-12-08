d3.csv("data/hourly.csv", d3.autoType).then(data => {
    data.forEach(d => {
        const day = d.date.getUTCDay();              // 0 = Sunday, 6 = Saturday
        d.dayType = (day === 0 || day === 6) ? "Weekend" : "Weekday";
    });
    drawLines("#hourly-chart", [
        {name: "Weekdays", color: "#000000", values: hourlyAverage(data, "Weekday"), peaks: [8, 17]},
        {name: "Weekends", color: "#6e767c", values: hourlyAverage(data, "Weekend"), peaks: [15]}
    ]);
});

function hourlyAverage(data, dayType, rider = "all", bike = "all") {
    const days = dayType === "Weekday" ? 21 : 10;
    const rows = data.filter(d => d.dayType === dayType
        && (rider === "all" || d.rider === rider)
        && (bike === "all" || d.bike === bike));
    return d3.range(24).map(h => d3.sum(rows.filter(d => d.hour === h), d => d.trips) / days);
}

const hourLabel = h => h === 0 ? "Midnight" : h === 12 ? "Noon" : h < 12 ? h + " AM" : (h - 12) + " PM";

function drawLines(id, series) {
    const width = 1060, height = 400, m = { top: 50, right: 20, bottom: 50, left: 60 };
    d3.select(id).selectAll("svg").remove();       // clear the old chart first
    const svg = d3.select(id).append("svg").attr("viewBox", [0, 0, width, height]);

    const x = d3.scaleLinear([0, 23], [m.left, width - m.right]);
    const y = d3.scaleLinear([0, d3.max(series, s => d3.max(s.values))], [height - m.bottom, m.top]).nice();

    svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickSize(-(width - m.left - m.right)));
    svg.append("g").attr("class", "grid").attr("transform", `translate(0,${height - m.bottom})`)
        .call(d3.axisBottom(x).tickValues([0, 3, 6, 9, 12, 15, 18, 21]).tickFormat(hourLabel));
    svg.append("text").attr("x", 0).attr("y", 20).text("Average trips per hour (Weekend vs. Weekday)");
    svg.append("text").attr("x", width - m.right).attr("y", height - 6).attr("text-anchor", "end").text("Hour the trip started");


    const line = d3.line().x((d, i) => x(i)).y(d => y(d));
    svg.selectAll(".series").data(series).join("path")
        .attr("class", "series").attr("fill", "none").attr("stroke-width", 3)
        .attr("stroke", s => s.color).attr("d", s => line(s.values));

    // Legend and red peak dots
    series.forEach((s, i) => {
        svg.append("rect").attr("x", width - 250 + i * 125).attr("y", 12).attr("width", 18).attr("height", 4).attr("fill", s.color);
        svg.append("text").attr("x", width - 226 + i * 125).attr("y", 20).text(s.name);
        (s.peaks || []).forEach(h => {
        svg.append("circle").attr("cx", x(h)).attr("cy", y(s.values[h])).attr("r", 7).attr("fill", "#A61E32");
        svg.append("text").attr("x", x(h)).attr("y", y(s.values[h]) - 14).attr("text-anchor", "middle").text(hourLabel(h));
        });
    });
}