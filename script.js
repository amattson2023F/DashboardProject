d3.csv("data/hourly.csv", d3.autoType).then(data => {
    data.forEach(d => {
        const day = d.date.getUTCDay();              // 0 = Sunday, 6 = Saturday
        d.dayType = (day === 0 || day === 6) ? "Weekend" : "Weekday";
    });

    /*Home screen Chart */
    drawLines("#hourly-chart", [
        {name: "Weekdays", color: "#22333F", values: hourlyAverage(data, "Weekday"), peaks: [8, 17]},
        {name: "Weekends", color: "#8A99A3", values: hourlyAverage(data, "Weekend"), peaks: [15]}
    ]);

    /*Explore (Select Bike and Rider Type) Chart*/
    function update() {
        const rider = d3.select("#rider").property("value");       
        const bike = d3.select("#bike").property("value");
        drawLines("#explore-lines", [                             
            {name: "Weekdays", color: "#22333F", values: hourlyAverage(data, "Weekday", rider, bike)},
            {name: "Weekends", color: "#8A99A3", values: hourlyAverage(data, "Weekend", rider, bike)}
        ]);
    }
    d3.selectAll("#rider, #bike").on("change", update);
    update();
});

function hourlyAverage(data, dayType, rider = "all", bike = "all") {
    const days = dayType === "Weekday" ? 21 : 10;
    const rows = data.filter(d => d.dayType === dayType
        && (rider === "all" || d.rider === rider)
        && (bike === "all" || d.bike === bike));
    return d3.range(24).map(h => d3.sum(rows.filter(d => d.hour === h), d => d.trips) / days);
}

const hourLabel = h => h === 0 ? "Midnight" : h === 12 ? "Noon" : h < 12 ? h + " AM" : (h - 12) + " PM";

/**Explore () */
function drawLines(id, series) {

    const width = 1060, height = 400, margin = { top: 50, right: 20, bottom: 50, left: 60 };

    d3.select(id).selectAll("svg").remove(); 

    const svg = d3.select(id).append("svg").attr("viewBox", [0, 0, width, height]);

    const x = d3.scaleLinear([0, 23], [margin.left, width - margin.right]);
    const y = d3.scaleLinear([0, d3.max(series, s => d3.max(s.values))], [height - margin.bottom, margin.top]).nice();

    svg.append("g").attr("class", "grid").attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(5).tickSize(-(width - margin.left - margin.right)));
    
    svg.append("g").attr("class", "grid").attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickValues([0, 3, 6, 9, 12, 15, 18, 21]).tickFormat(hourLabel));
    
    
    svg.append("text").attr("x", 0).attr("y", 20).text("Average trips per hour (Weekend vs. Weekday)");
    svg.append("text").attr("x", width - margin.right).attr("y", height - 6).attr("text-anchor", "end").text("Hour the trip started");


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

function updateCost() {
    const minutes = Math.ceil(+d3.select("#cost-min").property("value"));   
    const rides = +d3.select("#cost-rides").property("value") * 30 / 7;     
    const electric = d3.select("#cost-bike").property("value") === "electric";
    const rate = electric ? 0.35 : 0.15;                                    

    const single = 1 + minutes * rate;      
    const member = electric
        ? minutes * 0.15 
        : Math.max(0, minutes - 45) * 0.05;       

    const plans = [
        {name: "Single rides", cost: rides * single},
        {name: "30-day membership ($25)", cost: 25 + rides * member},      
        {name: "Annual membership ($120 a year)", cost: 120 * 30 / 365 + rides * member}
    ];
    drawCost("#cost-chart", plans, d3.least(plans, d => d.cost));
}
d3.selectAll("#cost-min, #cost-rides, #cost-bike").on("input", updateCost);
updateCost();

function drawCost(id, plans, best) {
    const width = 1060, height = 220, margin = { top: 10, right: 90, bottom: 50, left: 270 };
    
    d3.select(id).selectAll("svg").remove();
    
    const svg = d3.select(id).append("svg").attr("viewBox", [0, 0, width, height]);
    const x = d3.scaleLinear([0, d3.max(plans, d => d.cost)], [margin.left, width - margin.right]).nice();
    const y = d3.scaleBand(plans.map(d => d.name), [margin.top, height - margin.bottom]).padding(0.25);
    
    svg.append("g").attr("class", "grid").attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(6, "$,.0f").tickSize(-(height - margin.top - margin.bottom)));
    
    svg.selectAll(".plan").data(plans).join("rect").attr("class", "plan")
        .attr("x", margin.left).attr("width", d => x(d.cost) - margin.left)
        .attr("y", d => y(d.name)).attr("height", y.bandwidth())
        .attr("fill", d => d === best ? "#A61E32" : "#8A99A3");
    
    svg.selectAll(".plan-name").data(plans).join("text").attr("class", "plan-name")
        .attr("x", margin.left - 10).attr("y", d => y(d.name) + y.bandwidth() / 2 + 5).attr("text-anchor", "end").text(d => d.name);
    
    svg.selectAll(".plan-cost").data(plans).join("text").attr("class", "plan-cost")
        .attr("x", d => x(d.cost) + 8).attr("y", d => y(d.name) + y.bandwidth() / 2 + 5).text(d => "$" + d.cost.toFixed(2));
    
    svg.append("text").attr("x", width - margin.right).attr("y", height - 6).attr("text-anchor", "end").text("Dollars over 30 days (red is cheapest)");
}

//Promise the data, and then create the chart
Promise.all([
    d3.csv("data/stations.csv", d3.autoType),
    d3.csv("data/station_hours.csv", d3.autoType)
]).then(([stations, stationHours]) => {
    drawFlow("#flow-chart", flowRows(stations, stationHours));

    // Trip lookup: fill the suggestion list, then look up the trip
    d3.select("#station-list").selectAll("option").data(stations).join("option").attr("value", s => s.name);
    async function lookUp() {

        const from = stations.find(s => s.name === d3.select("#from").property("value"));
        const to = stations.find(s => s.name === d3.select("#to").property("value"));
        const time = d3.select("#time").property("value");
        
        d3.select("#trip-chart").selectAll("svg").remove();
        if (!from || !to) {
            d3.select("#trip-answer").text("Pick two stations from the list.");
            return;
        }
        
        const routes = await d3.csv(`data/routes/${from.id % 24}.csv`, d3.autoType);   
        const trips = routes.filter(d => d.s === from.id && d.e === to.id && (time === "all" || d.w === +time));

        const minutes = trips.flatMap(d => Array(d.n).fill(d.m));                      
        if (minutes.length === 0) {
            d3.select("#trip-answer").text("No trips could be found (August 2026). Try another time or a nearby station.");
            return;
        }
        
        const median = Math.round(d3.median(minutes));
        const leaving = stationBusy(stationHours, from.id, "out", time);
        const arriving = stationBusy(stationHours, to.id, "in", time);
        
        d3.select("#trip-answer").text(
            `Typical ride: ${median} minutes, based on ${minutes.length.toLocaleString()} trips. ` +
            `At that time, about ${leaving} bikes a day leave your start station and ${arriving} arrive at your end station.` +
            (minutes.length < 5 ? "Not very many many trips seen, given a rough guess" : ""));
        drawMinutes("#trip-chart", minutes, median);
        d3.select("#cost-min").property("value", median).dispatch("input");            
    }
    d3.selectAll("#from, #to, #time").on("change", lookUp);
    lookUp();
});

function flowRows(stations, stationHours) {
    const rows = stations.map(s => ({ name: s.name, am: 0, pm: 0 }));
    
    stationHours.forEach(d => {
        if (d.weekend === 1) return;                            
        const net = (d.out - d.in) / 21;
        if (d.hour >= 7 && d.hour <= 9) rows[d.s].am += net;
        if (d.hour >= 16 && d.hour <= 18) rows[d.s].pm += net;
    });
    rows.sort((a, b) => b.am - a.am);
    
    return [...rows.slice(0, 6), ...rows.slice(-6)];           
}

function drawFlow(id, rows) {
    const width = 1060, height = 470, m = { top: 45, right: 20, bottom: 55, left: 270 };
    const gap = 40, panel = (width - m.left - m.right - gap) / 2;
    
    d3.select(id).selectAll("svg").remove();
    
    const svg = d3.select(id).append("svg").attr("viewBox", [0, 0, width, height]);
    const most = d3.max(rows, d => Math.max(Math.abs(d.am), Math.abs(d.pm)));
    const x = d3.scaleLinear([-most, most], [0, panel]).nice();  // 0 sits in the middle
    const y = d3.scaleBand(rows.map(d => d.name), [m.top, height - m.bottom]).padding(0.25);

    [["am", "Morning, 7–10 AM"], ["pm", "Evening, 4–7 PM"]].forEach(([key, title], i) => {
        const g = svg.append("g").attr("transform", `translate(${m.left + i * (panel + gap)},0)`);
        g.append("text").attr("x", x(0)).attr("y", 25).attr("text-anchor", "middle").text(title);
        g.append("g").attr("class", "grid").attr("transform", `translate(0,${height - m.bottom})`)
            .call(d3.axisBottom(x).ticks(5).tickSize(-(height - m.top - m.bottom)));
        g.selectAll("rect").data(rows).join("rect")
            .attr("x", d => x(Math.min(0, d[key]))).attr("width", d => Math.abs(x(d[key]) - x(0)))
            .attr("y", d => y(d.name)).attr("height", y.bandwidth())
            .attr("fill", d => d[key] > 0 ? "#A61E32" : "#2B6CA3")
            .append("title").text(d => `${d.name}: ${d3.format("+.1f")(d[key])} bikes per weekday`);
    });
    svg.selectAll(".name").data(rows).join("text").attr("class", "name")
        .attr("x", m.left - 10).attr("y", d => y(d.name) + y.bandwidth() / 2 + 5).attr("text-anchor", "end").text(d => d.name);
    svg.append("text").attr("x", width - m.right).attr("y", height - 8).attr("text-anchor", "end")
        .text("Net bikes per weekday (bikes leaving - bikes arriving)");
}

function stationBusy(stationHours, id, direction, time) {
    const days = time === "all" ? 31 : time === "3" ? 10 : 21;
    const rows = stationHours.filter(d => {
        const w = d.weekend === 1 ? 3 : d.hour >= 7 && d.hour <= 9 ? 0 : d.hour >= 16 && d.hour <= 18 ? 1 : 2;
        return d.s === id && (time === "all" || w === +time);
    });
    
    return Math.round(d3.sum(rows, d => d[direction]) / days);
}

function drawMinutes(id, minutes, median) {
    const width = 1060, height = 300, m = { top: 40, right: 20, bottom: 50, left: 60 };
    
    d3.select(id).selectAll("svg").remove();
    
    const svg = d3.select(id).append("svg").attr("viewBox", [0, 0, width, height]);
    const longest = Math.max(10, Math.ceil(d3.quantile(minutes, 0.95)));
    const bars = d3.rollups(minutes.filter(d => d <= longest), v => v.length, d => d);   // [minute, how many trips]
    const x = d3.scaleBand(d3.range(1, longest + 1), [m.left, width - m.right]).padding(0.15);
    const y = d3.scaleLinear([0, d3.max(bars, d => d[1])], [height - m.bottom, m.top]).nice();
    const step = Math.ceil(longest / 20);
    
    svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(y).tickValues(y.ticks(4).filter(Number.isInteger)).tickFormat(d3.format(",")).tickSize(-(width - m.left - m.right)));
    
    svg.append("g").attr("class", "grid").attr("transform", `translate(0,${height - m.bottom})`)
        .call(d3.axisBottom(x).tickValues(x.domain().filter(d => d % step === 0)));
    
    svg.selectAll(".minute").data(bars).join("rect").attr("class", "minute")
        .attr("x", d => x(d[0])).attr("width", x.bandwidth())
        .attr("y", d => y(d[1])).attr("height", d => height - m.bottom - y(d[1]))
        .attr("fill", d => d[0] === median ? "#A61E32" : "#8A99A3")
        .append("title").text(d => `${d[0]} minutes: ${d[1]} trips`);
    
    svg.append("text").attr("x", 0).attr("y", 20).text("Number of trips (red is the average)");
    
    svg.append("text").attr("x", width - m.right).attr("y", height - 6).attr("text-anchor", "end").text("Minutes");
}

d3.selectAll("#from, #to")
    .on("focus", function () { this.dataset.old = this.value; this.value = ""; })
    .on("blur", function () { if (this.value === "") this.value = this.dataset.old; });


//Showing of the two kinds of stations
d3.csv("data/stations.csv", d3.autoType).then(stations => {
    const busy = stations.filter(d => d.starts >= 500);
    const width = 1060, height = 460, margin = { top: 45, right: 20, bottom: 55, left: 60 };
    const svg = d3.select("#station-chart").append("svg").attr("viewBox", [0, 0, width, height]);

    const x = d3.scaleLinear([0, d3.max(busy, d => d.commute_share)], [margin.left, width - margin.right]).nice();
    const y = d3.scaleLinear([0, d3.max(busy, d => d.median_min)], [height - margin.bottom, margin.top]).nice();
    const size = d3.scaleSqrt([0, d3.max(busy, d => d.starts)], [0, 16]);

    svg.append("g").attr("class", "grid").attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(6).tickSize(-(width - margin.left - margin.right)));
    svg.append("g").attr("class", "grid").attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(6, ".0%"));

    svg.selectAll("circle").data(busy).join("circle")
        .attr("cx", d => x(d.commute_share)).attr("cy", d => y(d.median_min)).attr("r", d => size(d.starts))
        .attr("fill", d => d.median_min >= 15 ? "#A61E32" : "#8A99A3").attr("fill-opacity", 0.7).attr("stroke", "white")
        .append("title").text(d => `${d.name}: ${d.median_min.toFixed(1)} minute typical ride, ${d3.format(".0%")(d.commute_share)} in rush hour`);

    const names = ["Gravelly Point", "Lincoln Memorial", "Jefferson Memorial", "17th & K St NW / Farragut Square"];

    svg.selectAll(".place").data(busy.filter(d => names.includes(d.name))).join("text").attr("class", "place")
        .attr("x", d => x(d.commute_share) + (d.commute_share > 0.4 ? 0 : 26))
        .attr("y", d => y(d.median_min) + (d.commute_share > 0.4 ? 32 : 5))
        .attr("text-anchor", d => d.commute_share > 0.4 ? "middle" : "start").text(d => d.name);
    svg.append("text").attr("x", 0).attr("y", 20).text("Typical ride (median minutes)");
    svg.append("text").attr("x", width - margin.right).attr("y", height - 8).attr("text-anchor", "end")
        .text("Percent of station's trips that start during the weekday rush");
})