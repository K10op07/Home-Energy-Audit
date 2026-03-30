const applianceData = {
    "Fan": 75,
    "LED Bulb": 10,
    "Tube Light": 40,
    "LED TV": 100,
    "Refrigerator": 200,
    "Air Conditioner": 1500,
    "Washing Machine": 500,
    "Laptop": 65,
    "Desktop Computer": 200,
    "Mobile Charger": 5,
    "Microwave Oven": 1200,
    "Electric Kettle": 1500,
    "Geyser (Water Heater)": 2000,
    "Iron": 1000,
    "Mixer Grinder": 750,
    "Ceiling Light": 20,
    "Water Pump": 750
};

function addRow() {
    let table = document.getElementById("applianceTable");
    let row = table.insertRow();

    let options = Object.keys(applianceData)
        .map(item => `<option value="${item}">${item}</option>`)
        .join("");

    row.innerHTML = `
  <td>
    <select onchange="updatePower(this)">
      <option>Select</option>
      ${options}
    </select>
  </td>
  <td><input type="number" readonly></td>
  <td><input type="number" min="0" placeholder="Hours"></td>
  <td><input type="number" min="1" placeholder="Qty"></td>
  <td><button onclick="deleteRow(this)">❌</button></td>
`;
}

function updatePower(select) {

    let selectedValue = select.value;

    // 🔹 Get all selected appliances
    let allSelects = document.querySelectorAll("#applianceTable select");

    let count = 0;

    allSelects.forEach(s => {
        if (s.value === selectedValue) {
            count++;
        }
    });

    // 🔴 If duplicate found
    if (count > 1) {
        alert("⚠️ This appliance is already selected!");

        select.value = "Select"; // reset selection

        // clear power field
        let row = select.parentElement.parentElement;
        row.querySelector("input").value = "";

        return;
    }

    // ✅ Normal behavior (set power)
    let row = select.parentElement.parentElement;
    let powerInput = row.querySelector("input");

    powerInput.value = applianceData[selectedValue] || "";
}

function deleteRow(btn) {
    btn.parentElement.parentElement.remove();
}

function resetApp() {
    if (!confirm("⚠️ This will clear all data. Continue?")) return;
    // 1️⃣ Reset table (keep header)
    let table = document.getElementById("applianceTable");
    table.innerHTML = `
    <tr>
      <th>Appliance</th>
      <th>Power (W)</th>
      <th>Hours/Day</th>
      <th>Quantity</th>
      <th>Action</th>
    </tr>
  `;

    // 2️⃣ Clear summary cards
    document.getElementById("unitsCard").innerHTML =
        "⚡ <b>Total Units</b><br> 0 kWh";

    document.getElementById("costCard").innerHTML =
        "💰 <b>Total Cost</b><br> ₹0";

    // 3️⃣ Clear percentage breakdown
    document.getElementById("percentageBox").innerHTML =
        "<h3>Energy Usage Breakdown</h3>";

    // 4️⃣ Destroy chart
    if (chart) {
        chart.destroy();
        chart = null; // 🔥 important
    }

    // 5️⃣ Clear LocalStorage
    localStorage.removeItem("energyData");
}

function calculate() {
    let rows = document.querySelectorAll("#applianceTable tr");
    let total = 0;

    rows.forEach((row, index) => {
        if (index === 0) return;

        let inputs = row.querySelectorAll("input");

        if (inputs.length < 3) return;

        let power = Math.max(0, Number(inputs[0].value));
        let hours = Math.max(0, Number(inputs[1].value));
        let qty = Math.max(1, Number(inputs[2].value));

        let energy = (power * hours * qty) / 1000;

        total += energy;
    });

    let cost = total * 8;

    document.getElementById("unitsCard").innerHTML = `
  ⚡ <b>Total Units</b><br>
  ${total.toFixed(2)} kWh
`;

    document.getElementById("costCard").innerHTML = `
  💰 <b>Total Cost</b><br>
  ₹${cost.toFixed(2)}
`;

    let labels = [];
    let values = [];

    rows.forEach((row, index) => {
        if (index === 0) return;

        let appliance = row.querySelector("select")?.value || "Unknown";
        let inputs = row.querySelectorAll("input");

        let power = Math.max(0, Number(inputs[0].value));
        let hours = Math.max(0, Number(inputs[1].value));
        let qty = Math.max(1, Number(inputs[2].value));

        let energy = (power * hours * qty) / 1000;

        labels.push(appliance);
        values.push(energy);
    });

    // 🔹 Step 1: Combine data
    let breakdown = [];

    values.forEach((value, index) => {
        breakdown.push({
            name: labels[index],
            energy: value
        });
    });

    // 🔹 Step 2: Sort (highest first)
    breakdown.sort((a, b) => b.energy - a.energy);

    // 🔹 Step 3: Generate ranked UI
    let percentageHTML = "<h3>Energy Usage Breakdown</h3>";

    breakdown.forEach((item, index) => {
        let percent = (item.energy / total) * 100;

percentageHTML += `
  <div style="margin:10px 0;">
    
    <div style="display:flex; justify-content:space-between;">
      <span><b>#${index + 1} ${item.name}</b></span>
      <span>${percent.toFixed(1)}%</span>
    </div>

    <div style="
      background:#ddd;
      border-radius:8px;
      overflow:hidden;
      height:10px;
    ">
      <div class="bar" data-width="${percent}" style="
        width:0%;
        height:100%;
        background:${index === 0 ? "#ff9800" : "#667eea"};
      ">
      </div>
    </div>

  </div>
`;
    });
    

    document.getElementById("percentageBox").innerHTML = percentageHTML;

    setTimeout(() => {
  let bars = document.querySelectorAll(".bar");

  bars.forEach((bar, index) => {
    setTimeout(() => {
      bar.style.width = bar.getAttribute("data-width") + "%";
    }, index * 150);
  });
}, 100);
    generateChart(labels, values);

    saveData();
    // AUTO SCROLL
    document.getElementById("resultSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

let chart;

function generateChart(labels, values) {

    if (chart) {
        chart.destroy();
    }

    const ctx = document.getElementById("energyChart");

    chart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: labels,
            datasets: [{
                data: values
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true   // 🔥 CHANGE THIS TO TRUE
        }
    });
}

function saveData() {
    let rows = document.querySelectorAll("#applianceTable tr");
    let data = [];

    rows.forEach((row, index) => {
        if (index === 0) return;

        let inputs = row.querySelectorAll("input");
        let appliance = row.querySelector("select")?.value;

        if (inputs.length < 3) return;

        data.push({
            appliance: appliance,
            power: inputs[0].value,
            hours: inputs[1].value,
            qty: inputs[2].value
        });
    });

    localStorage.setItem("energyData", JSON.stringify(data));
}

window.onload = function () {
    let saved = JSON.parse(localStorage.getItem("energyData")) || [];

    saved.forEach(item => {
        addRow();

        let lastRow = document.querySelector("#applianceTable tr:last-child");

        let select = lastRow.querySelector("select");
        select.value = item.appliance;
        updatePower(select);

        let inputs = lastRow.querySelectorAll("input");

        inputs[1].value = item.hours;
        inputs[2].value = item.qty;
    });
};

function toggleTheme() {
    document.body.classList.toggle("dark");

    let btn = document.getElementById("themeBtn");

    // 🔥 Change icon based on mode
    if (document.body.classList.contains("dark")) {
        btn.innerText = "☀️"; // light mode icon
    } else {
        btn.innerText = "🌙"; // dark mode icon
    }
}