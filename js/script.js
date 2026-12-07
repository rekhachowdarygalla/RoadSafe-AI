
// ==========================================
// 1. LOGIN ROLE MANAGEMENT
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    const params = new URLSearchParams(window.location.search);
    const role = params.get("role");

    const title = document.getElementById("loginTitle");
    const description = document.getElementById("loginDescription");

    if (role === "citizen") {
        title.textContent = "Citizen Login";
        description.textContent = "Login to report road damages";
    } else if (role === "authority") {
        title.textContent = "Authority Login";
        description.textContent = "Login to manage road maintenance";
    } else {
        title.textContent = "Invalid Login Role";
        description.textContent = "Please return to the home page.";
        loginForm.querySelector("button").disabled = true;
    }

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {
            alert("Please enter email and password.");
            return;
        }

        if (!role || (role !== "citizen" && role !== "authority")) {
            alert("Invalid login role.");
            return;
        }

        // DEMO LOGIN ONLY

        if (role === "citizen") {
            window.location.href = "citizen-dashboard.html";
        } else {
            window.location.href = "authority-dashboard.html";
        }

    });

}


// ==========================================
// 2. SHARED REPORT STORAGE
// ==========================================

function getRoadReports() {

    try {

        const savedReports = JSON.parse(
            localStorage.getItem("roadReports")
        );

        return Array.isArray(savedReports) ? savedReports : [];

    } catch (error) {

        console.error("Could not read saved reports:", error);
        return [];

    }

}


function saveRoadReports(reports) {

    localStorage.setItem(
        "roadReports",
        JSON.stringify(reports)
    );

}


// ==========================================
// 3. AI PREDICTION DISPLAY HELPER
// ==========================================

function getAIPredictionText(report) {

    const ai = report.aiResult;

    if (!ai || !ai.predictions) {
        return "AI Prediction: Not available";
    }

    let text = "AI PREDICTION RESULTS\n\n";

    Object.entries(ai.predictions).forEach(([category, score]) => {
        text += `${category}: ${Number(score).toFixed(2)}%\n`;
    });

    text += "\nHighest Scoring Category: ";
    text += ai.highest_scoring_category || "Unknown";

    return text;

}


// ==========================================
// 4. IMAGE DISPLAY HELPER
// ==========================================

function createReportImage(report) {

    if (!report.imageUrl) {
        return null;
    }

    const image = document.createElement("img");

    image.src = report.imageUrl;
    image.alt = "Uploaded road damage";

    image.style.width = "200px";
    image.style.maxWidth = "100%";
    image.style.height = "auto";
    image.style.display = "block";
    image.style.margin = "10px 0";
    image.style.borderRadius = "8px";
    image.style.objectFit = "cover";

    image.onerror = function() {
        image.style.display = "none";
    };

    return image;

}


// ==========================================
// 5. AUTHORITY DASHBOARD
// ==========================================

const authorityTable = document.getElementById(
    "authorityReportTable"
);

if (authorityTable) {

    let reports = getRoadReports();


    // DISPLAY AUTHORITY REPORTS

    function displayAuthorityReports() {

        reports = getRoadReports();

        authorityTable.innerHTML = "";

        if (reports.length === 0) {

            authorityTable.innerHTML = `
                <tr>
                    <td colspan="4">No road reports available.</td>
                </tr>
            `;

        }


        reports.forEach((report, index) => {

            const row = document.createElement("tr");


            // LOCATION, IMAGE AND AI PREDICTION

            const locationCell = document.createElement("td");

            const locationHeading = document.createElement("strong");

            locationHeading.textContent = report.location;

            locationCell.appendChild(locationHeading);


            // DISPLAY ROAD IMAGE

            const roadImage = createReportImage(report);

            if (roadImage) {
                locationCell.appendChild(roadImage);
            }


            // AI PREDICTION

            const aiPrediction = document.createElement("pre");

            aiPrediction.textContent = getAIPredictionText(report);

            aiPrediction.style.whiteSpace = "pre-line";

            locationCell.appendChild(aiPrediction);


            // RISK LEVEL

            const riskCell = document.createElement("td");

            const riskSelect = document.createElement("select");

            riskSelect.id = `risk${index}`;

            [
                "Pending AI Analysis",
                "High",
                "Medium",
                "Low"
            ].forEach(value => {

                const option = document.createElement("option");

                option.value = value;
                option.textContent = value;

                riskSelect.appendChild(option);

            });

            riskSelect.value = report.risk || "Pending AI Analysis";

            riskCell.appendChild(riskSelect);


            // REPORT STATUS

            const statusCell = document.createElement("td");

            const statusSelect = document.createElement("select");

            statusSelect.id = `status${index}`;

            [
                "Pending",
                "Verified",
                "Under Repair",
                "Resolved"
            ].forEach(value => {

                const option = document.createElement("option");

                option.value = value;
                option.textContent = value;

                statusSelect.appendChild(option);

            });

            statusSelect.value = report.status || "Pending";

            statusCell.appendChild(statusSelect);


            // UPDATE BUTTON

            const actionCell = document.createElement("td");

            const updateButton = document.createElement("button");

            updateButton.textContent = "Update";

            updateButton.addEventListener("click", function() {
                updateReport(index);
            });

            actionCell.appendChild(updateButton);


            // ADD CELLS TO ROW

            row.appendChild(locationCell);
            row.appendChild(riskCell);
            row.appendChild(statusCell);
            row.appendChild(actionCell);

            authorityTable.appendChild(row);

        });


        updateAuthorityStats();

        displayMaintenance();

    }


    // UPDATE REPORT

    function updateReport(index) {

        reports = getRoadReports();

        if (!reports[index]) return;

        reports[index].risk = document.getElementById(
            `risk${index}`
        ).value;

        reports[index].status = document.getElementById(
            `status${index}`
        ).value;

        saveRoadReports(reports);

        alert("Report updated successfully!");

        displayAuthorityReports();

    }


    // AUTHORITY DASHBOARD STATISTICS

    function updateAuthorityStats() {

        document.getElementById("authorityTotal").textContent =
            reports.length;

        document.getElementById("authorityHigh").textContent =
            reports.filter(r => r.risk === "High").length;

        document.getElementById("authorityRepair").textContent =
            reports.filter(r => r.status === "Under Repair").length;

        document.getElementById("authorityResolved").textContent =
            reports.filter(r => r.status === "Resolved").length;


        document.getElementById("analyticsInfo").innerHTML = `

            <p>Total Reports: ${reports.length}</p>

            <p>High Risk Roads:
                ${reports.filter(r => r.risk === "High").length}
            </p>

            <p>Under Repair:
                ${reports.filter(r => r.status === "Under Repair").length}
            </p>

            <p>Resolved Issues:
                ${reports.filter(r => r.status === "Resolved").length}
            </p>

        `;

    }


    // MAINTENANCE MANAGEMENT

    function displayMaintenance() {

        const list = document.getElementById("maintenanceList");

        list.innerHTML = "";

        const activeReports = reports
            .map((report, index) => ({ ...report, index }))
            .filter(report =>
                report.status === "Under Repair" ||
                report.status === "Pending" ||
                report.status === "Verified"
            );


        if (activeReports.length === 0) {

            list.textContent = "No active maintenance activities.";

            return;

        }


        activeReports.forEach(report => {

            const item = document.createElement("div");

            item.className = "maintenance-item";


            const heading = document.createElement("h3");

            heading.textContent = "Location: " + report.location;


            // DISPLAY ROAD IMAGE

            const roadImage = createReportImage(report);

            
            const risk = document.createElement("p");

            risk.textContent = "Risk Level: " + report.risk;


            const aiResult = document.createElement("pre");

            aiResult.textContent = getAIPredictionText(report);

            aiResult.style.whiteSpace = "pre-line";


            const status = document.createElement("p");

            status.textContent = "Status: " + report.status;


            const teamText = document.createElement("p");

            teamText.textContent = "Team: " + (report.team || "Not Assigned");


            const teamSelect = document.createElement("select");

            teamSelect.id = `team${report.index}`;

            const teams = [
                "",
                "Maintenance Team A",
                "Maintenance Team B",
                "Maintenance Team C"
            ];

            teams.forEach(team => {

                const option = document.createElement("option");

                option.value = team;

                option.textContent = team || "Select Team";

                teamSelect.appendChild(option);

            });

            teamSelect.value = report.team || "";


            const assignButton = document.createElement("button");

            assignButton.textContent = "Assign Team";

            assignButton.addEventListener("click", function() {
                assignTeam(report.index);
            });


            item.appendChild(heading);

            if (roadImage) {
                item.appendChild(roadImage);
            }

            item.appendChild(risk);
            item.appendChild(aiResult);
            item.appendChild(status);
            item.appendChild(teamText);
            item.appendChild(teamSelect);
            item.appendChild(assignButton);

            list.appendChild(item);

        });

    }


    // ASSIGN MAINTENANCE TEAM

    function assignTeam(index) {

        reports = getRoadReports();

        if (!reports[index]) return;

        const team = document.getElementById(
            `team${index}`
        ).value;


        if (!team) {
            alert("Please select a maintenance team.");
            return;
        }


        reports[index].team = team;

        if (reports[index].status === "Pending") {
            reports[index].status = "Verified";
        }


        saveRoadReports(reports);

        alert("Maintenance team assigned successfully!");

        displayAuthorityReports();

    }


    // INITIALIZE AUTHORITY DASHBOARD

    displayAuthorityReports();

}


// ==========================================
// 6. CITIZEN DASHBOARD
// ==========================================

const citizenForm = document.getElementById(
    "citizenReportForm"
);

if (citizenForm) {

    let reports = getRoadReports();

    const imageInput = document.getElementById("roadImage");

    const imagePreview = document.getElementById("imagePreview");


    // IMAGE PREVIEW

    imageInput.addEventListener("change", function() {

        const image = imageInput.files[0];

        if (!image) {

            imagePreview.style.display = "none";

            imagePreview.removeAttribute("src");

            return;

        }


        if (!["image/jpeg", "image/png"].includes(image.type)) {

            alert("Please select a JPG or PNG image.");

            imageInput.value = "";

            imagePreview.style.display = "none";

            return;

        }


        const reader = new FileReader();

        reader.onload = function(event) {

            imagePreview.src = event.target.result;

            imagePreview.style.display = "block";

        };

        reader.readAsDataURL(image);

    });


    // DISPLAY CITIZEN REPORTS

    function displayCitizenReports() {

        reports = getRoadReports();

        const history = document.getElementById(
            "citizenReportHistory"
        );

        history.innerHTML = "";


        reports.forEach(report => {

            const item = document.createElement("div");

            item.className = "maintenance-item";


            const heading = document.createElement("h3");

            heading.textContent = report.location;


            const risk = document.createElement("p");

            risk.textContent = "Risk: " + report.risk;


            const status = document.createElement("p");

            status.textContent = "Status: " + report.status;


            const description = document.createElement("p");

            description.textContent = "Description: " + report.description;


            const imageName = document.createElement("p");

            imageName.textContent = "Image: " + (report.imageName || "Not available");


            // DISPLAY ROAD IMAGE

            const roadImage = createReportImage(report);


            // AI PREDICTION RESULTS

            const aiPrediction = document.createElement("pre");

            aiPrediction.textContent = getAIPredictionText(report);

            aiPrediction.style.whiteSpace = "pre-line";


            const date = document.createElement("p");

            date.textContent = "Date: " + report.date;


            item.appendChild(heading);
            item.appendChild(risk);
            item.appendChild(status);
            item.appendChild(description);

            if (roadImage) {
                item.appendChild(roadImage);
            }

            item.appendChild(imageName);
            item.appendChild(aiPrediction);
            item.appendChild(date);

            history.appendChild(item);

        });


        if (reports.length === 0) {
            history.textContent = "No reports submitted yet.";
        }


        // CITIZEN STATISTICS

        document.getElementById("myReports").textContent =
            reports.length;

        document.getElementById("myHighRisk").textContent =
            reports.filter(r => r.risk === "High").length;

        document.getElementById("myResolved").textContent =
            reports.filter(r => r.status === "Resolved").length;

        document.getElementById("myCredits").textContent =
            reports.reduce(
                (total, r) => total + (r.credits || 0),
                0
            );

    }


    // SUBMIT ROAD REPORT

    citizenForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const image = imageInput.files[0];

        const location = document.getElementById(
            "roadLocation"
        ).value.trim();

        const description = document.getElementById(
            "roadDescription"
        ).value.trim();


        if (!image || !location || !description) {
            alert("Please fill in all fields.");
            return;
        }


        const allowedTypes = [
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(image.type)) {
            alert("Only JPG and PNG images are allowed.");
            return;
        }


        if (image.size > 10 * 1024 * 1024) {
            alert("Image size must be less than 10 MB.");
            return;
        }


        const submitButton = document.getElementById(
            "submitReportButton"
        );

        submitButton.disabled = true;

        submitButton.textContent = "Uploading...";


        const formData = new FormData();

        formData.append("image", image);


        try {

            const response = await fetch(
                "https://roadsafe-ai-backend-rftb.onrender.com/api/upload",
                {
                    method: "POST",
                    body: formData
                }
            );


            const result = await response.json();


            if (!response.ok) {

                throw new Error(
                    result.message || result.error || "Image upload failed."
                );

            }


            // SAVE REPORT WITH IMAGE URL AND AI PREDICTIONS

            const newReport = {

                location: location,

                description: description,

                imageName: result.filename,

                imageUrl: result.image_url || "",

                aiResult: result.ai_result || null,

                risk: "Pending AI Analysis",

                status: "Pending",

                credits: 0,

                date: new Date().toLocaleString(),

                team: ""

            };


            reports = getRoadReports();

            reports.push(newReport);

            saveRoadReports(reports);


            alert(
                "Road image uploaded and report submitted successfully!"
            );


            citizenForm.reset();

            imagePreview.style.display = "none";

            imagePreview.removeAttribute("src");

            displayCitizenReports();


        } catch (error) {

            console.error("Upload error:", error);

            alert("Image upload failed: " + error.message);

        } finally {

            submitButton.disabled = false;

            submitButton.textContent = "Submit Report";

        }

    });


    // INITIALIZE CITIZEN DASHBOARD

    displayCitizenReports();

}


// ==========================================
// 7. REFRESH DASHBOARD DATA
// ==========================================

window.addEventListener("storage", function(event) {

    if (event.key === "roadReports") {
        window.location.reload();
    }

});
