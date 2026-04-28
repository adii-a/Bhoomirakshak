document.addEventListener('DOMContentLoaded', () => {
    const uploadInput = document.getElementById('upload');
    const dropZone = document.getElementById('drop-zone');
    const placeholder = document.getElementById('upload-placeholder');
    const crisisSelect = document.getElementById('crisis');
    const analyzeBtn = document.getElementById('analyze-btn');
    
    const blueprintImg = document.getElementById('blueprint-img');
    const annotationLayer = document.getElementById('annotation-layer');
    const interactiveSvg = document.getElementById('interactive-svg');
    
    const btnLocation = document.getElementById('tool-location');
    const btnDanger = document.getElementById('tool-danger');
    const btnClear = document.getElementById('tool-clear');
    
    const processingOverlay = document.getElementById('processing-overlay');
    const processingStep = document.getElementById('processing-step');
    const progressBar = document.getElementById('progress-bar');
    
    const legend = document.getElementById('legend');
    const analysisDetails = document.getElementById('analysis-details');
    const analysisText = document.getElementById('analysis-text');
    const resetBtn = document.getElementById('reset-btn');
    
    const svgNS = "http://www.w3.org/2000/svg";
    
    // --- State ---
    let activeTool = 'location';
    let userLoc = null;
    let customDangerZones = [];
    
    // --- Tool Event Listeners ---
    btnLocation.addEventListener('click', () => {
        activeTool = 'location';
        btnLocation.classList.add('active');
        btnDanger.classList.remove('active');
    });
    btnDanger.addEventListener('click', () => {
        activeTool = 'danger';
        btnDanger.classList.add('active');
        btnLocation.classList.remove('active');
    });
    btnClear.addEventListener('click', () => {
        resetView(true);
    });
    
    // Interactive SVG Click
    interactiveSvg.addEventListener('click', (e) => {
        const pt = interactiveSvg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const svgP = pt.matrixTransform(interactiveSvg.getScreenCTM().inverse());
        
        if (activeTool === 'location') {
            userLoc = { x: svgP.x, y: svgP.y };
        } else if (activeTool === 'danger') {
            customDangerZones.push({ x: svgP.x, y: svgP.y, r: 60 });
        }
        redrawInteractive();
        checkReadiness();
    });
    
    function redrawInteractive() {
        // We only clear the interactive layer, not the final results layer
        interactiveSvg.innerHTML = '';
        
        customDangerZones.forEach(z => {
            const circle = document.createElementNS(svgNS, "circle");
            circle.setAttribute("cx", z.x);
            circle.setAttribute("cy", z.y);
            circle.setAttribute("r", z.r);
            circle.setAttribute("class", "zone-danger");
            circle.style.opacity = "0.7";
            interactiveSvg.appendChild(circle);
        });
        
        if (userLoc) {
            const circle = document.createElementNS(svgNS, "circle");
            circle.setAttribute("cx", userLoc.x);
            circle.setAttribute("cy", userLoc.y);
            circle.setAttribute("r", "8");
            circle.setAttribute("class", "user-dot");
            interactiveSvg.appendChild(circle);
        }
    }
    
    // --- Other Event Listeners ---
    uploadInput.addEventListener('change', handleFileSelect);
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            uploadInput.files = e.dataTransfer.files;
            handleFileSelect();
        }
    });
    
    crisisSelect.addEventListener('change', () => {
        const crisis = crisisSelect.value;
        if (crisis === 'earthquake' || crisis === 'flood') {
            btnDanger.classList.add('disabled');
            if (activeTool === 'danger') {
                activeTool = 'location';
                btnLocation.classList.add('active');
                btnDanger.classList.remove('active');
            }
            customDangerZones = [];
            redrawInteractive();
        } else {
            btnDanger.classList.remove('disabled');
        }
        checkReadiness();
    });
    analyzeBtn.addEventListener('click', runAnalysis);
    resetBtn.addEventListener('click', () => resetView(true));
    
    // --- Functions ---
    
    function handleFileSelect() {
        const file = uploadInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                blueprintImg.src = e.target.result;
                placeholder.innerHTML = `<span class="icon">✅</span><span>${file.name}</span>`;
                checkReadiness();
            };
            reader.readAsDataURL(file);
        }
    }
    
    function checkReadiness() {
        if (crisisSelect.value !== "" && userLoc !== null) {
            analyzeBtn.disabled = false;
        } else {
            analyzeBtn.disabled = true;
        }
    }
    
    async function runAnalysis() {
        const crisis = crisisSelect.value;
        if (!crisis || !userLoc) return;
        
        // Hide interactive SVG during analysis to replace with final
        interactiveSvg.classList.add('hidden');
        
        // Reset previous analysis
        // annotationLayer will hold the final SVG
        const existingResult = document.getElementById('result-svg');
        if (existingResult) existingResult.remove();
        
        legend.classList.add('hidden');
        analysisDetails.classList.add('hidden');
        resetBtn.classList.add('hidden');
        blueprintImg.style.filter = 'none';
        
        // Start processing UI
        processingOverlay.classList.remove('hidden');
        analyzeBtn.disabled = true;
        crisisSelect.disabled = true;
        
        // AI Simulation Steps
        const steps = [
            { text: "Mapping interactive coordinates...", progress: 20, delay: 600 },
            { text: "Running spatial hazard algorithms...", progress: 45, delay: 1000 },
            { text: "Calculating A* pathfinding graph...", progress: 75, delay: 1200 },
            { text: "Plotting safest escape trajectory...", progress: 95, delay: 800 },
            { text: "Finalizing response protocol...", progress: 100, delay: 400 }
        ];
        
        for (const step of steps) {
            processingStep.innerText = step.text;
            progressBar.style.width = `${step.progress}%`;
            await new Promise(r => setTimeout(r, step.delay));
        }
        
        processingOverlay.classList.add('hidden');
        progressBar.style.width = '0%';
        
        displayResults(crisis);
        
        analyzeBtn.disabled = false;
        crisisSelect.disabled = false;
        legend.classList.remove('hidden');
        analysisDetails.classList.remove('hidden');
        resetBtn.classList.remove('hidden');
    }
    
    function displayResults(crisisType) {
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("id", "result-svg");
        svg.setAttribute("width", "100%");
        svg.setAttribute("height", "100%");
        svg.setAttribute("viewBox", "0 0 1000 600");
        svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
        svg.style.position = "absolute";
        svg.style.top = "0";
        svg.style.left = "0";
        
        let tintColor = "rgba(0,0,0,0)";
        if (crisisType === 'fire') tintColor = "rgba(239, 68, 68, 0.15)";
        if (crisisType === 'flood') tintColor = "rgba(14, 165, 233, 0.2)";
        if (crisisType === 'gas') tintColor = "rgba(16, 185, 129, 0.15)";
        if (crisisType === 'earthquake') tintColor = "rgba(245, 158, 11, 0.15)";
        
        blueprintImg.style.filter = "brightness(0.7) contrast(1.1)";
        
        // Explanation text and Danger Zones
        let explanationText = "";
        let finalDangerZones = customDangerZones; // Use custom zones for Fire/Gas
        
        if (crisisType === 'fire') {
            explanationText = "<strong>Active Pathfinding:</strong> The AI has calculated a route navigating around high thermal signatures (<span class='text-red-400'>Red Zones</span>). Follow the blue route immediately to the nearest exit.";
        } else if (crisisType === 'earthquake') {
            explanationText = "<strong>Automated Pathfinding:</strong> The route avoids structural stress points and potential collapse zones (<span class='text-red-400'>Red Zones</span>). Move swiftly but cautiously along the blue path.";
            // Automated danger zones
            finalDangerZones = [
                {x: 450, y: 300, r: 100},
                {x: 200, y: 450, r: 80},
                {x: 800, y: 150, r: 90}
            ];
        } else if (crisisType === 'flood') {
            explanationText = "<strong>Automated Pathfinding:</strong> The generated path avoids rapidly rising water levels (<span class='text-red-400'>Red Zones</span>). Proceed to higher ground exits.";
            // Automated danger zones
            finalDangerZones = [
                {x: 500, y: 500, r: 150},
                {x: 150, y: 550, r: 100},
                {x: 850, y: 550, r: 100}
            ];
        } else if (crisisType === 'gas') {
            explanationText = "<strong>Active Pathfinding:</strong> The route keeps you out of the active dispersion cloud of toxic fumes (<span class='text-red-400'>Red Zones</span>). Move quickly to the safe exits.";
        }
        
        // Run A* Pathfinding
        const pathPoints = findEscapeRoute(userLoc.x, userLoc.y, finalDangerZones);
        
        if (!pathPoints) {
            explanationText = "<strong><span class='text-red-400'>WARNING: NO SAFE ROUTE FOUND.</span></strong> You are surrounded by danger zones. Shelter in place if possible or re-evaluate your immediate surroundings.";
        }
        
        analysisText.innerHTML = explanationText;
        
        // Draw Danger Zones
        finalDangerZones.forEach(z => {
            const circle = document.createElementNS(svgNS, "circle");
            circle.setAttribute("cx", z.x);
            circle.setAttribute("cy", z.y);
            circle.setAttribute("r", z.r);
            circle.setAttribute("class", "zone-danger");
            svg.appendChild(circle);
        });
        
        // Draw Exits (Safe Zones)
        const exits = [
            {x: 100, y: 0}, {x: 900, y: 0}, 
            {x: 500, y: 600}, 
            {x: 0, y: 300}, {x: 1000, y: 300}
        ];
        exits.forEach(e => {
            const safe = document.createElementNS(svgNS, "circle");
            safe.setAttribute("cx", e.x);
            safe.setAttribute("cy", e.y);
            safe.setAttribute("r", "80");
            safe.setAttribute("class", "zone-safe");
            svg.appendChild(safe);
        });
        
        // Draw Calculated Path
        if (pathPoints && pathPoints.length > 0) {
            const pathNode = document.createElementNS(svgNS, "path");
            let d = `M${pathPoints[0].x},${pathPoints[0].y}`;
            for (let i = 1; i < pathPoints.length; i++) {
                d += ` L${pathPoints[i].x},${pathPoints[i].y}`;
            }
            pathNode.setAttribute("d", d);
            pathNode.setAttribute("class", "route-escape");
            svg.appendChild(pathNode);
        }

        // Draw User Location
        const userDot = document.createElementNS(svgNS, "circle");
        userDot.setAttribute("cx", userLoc.x);
        userDot.setAttribute("cy", userLoc.y);
        userDot.setAttribute("r", "8");
        userDot.setAttribute("class", "user-dot");
        svg.appendChild(userDot);
        
        // Apply tint
        annotationLayer.style.backgroundColor = tintColor;
        annotationLayer.appendChild(svg);
    }
    
    // A* Pathfinding Algorithm
    function findEscapeRoute(startX, startY, dangerZones) {
        const cellW = 20;
        const cols = 50;
        const rows = 30;
        
        // Grid coordinates for exits
        const exits = [
            { c: 5, r: 0 }, { c: 45, r: 0 }, 
            { c: 25, r: 29 }, 
            { c: 0, r: 15 }, { c: 49, r: 15 }
        ];
        
        const startC = Math.max(0, Math.min(cols - 1, Math.floor(startX / cellW)));
        const startR = Math.max(0, Math.min(rows - 1, Math.floor(startY / cellW)));
        
        // Build grid
        const grid = [];
        for(let r = 0; r < rows; r++) {
            grid[r] = [];
            for(let c = 0; c < cols; c++) {
                const px = c * cellW + cellW/2;
                const py = r * cellW + cellW/2;
                let impassable = false;
                for(let z of dangerZones) {
                    const dx = px - z.x;
                    const dy = py - z.y;
                    if (Math.sqrt(dx*dx + dy*dy) < z.r + 15) impassable = true; // +15 padding
                }
                grid[r][c] = { r, c, impassable, g: 0, h: 0, f: 0, parent: null };
            }
        }
        
        // Fail if start is impassable
        if (grid[startR][startC].impassable) return null;
        
        let openList = [];
        let closedList = new Set();
        
        openList.push(grid[startR][startC]);
        
        while(openList.length > 0) {
            let lowestIdx = 0;
            for(let i=1; i<openList.length; i++) {
                if(openList[i].f < openList[lowestIdx].f) lowestIdx = i;
            }
            let current = openList[lowestIdx];
            
            // Check if reached exit
            let reachedExit = exits.find(e => e.r === current.r && e.c === current.c);
            // Also exit if we reach the very edge
            if(current.r === 0 || current.r === rows-1 || current.c === 0 || current.c === cols-1) {
                reachedExit = true;
            }

            if(reachedExit) {
                let path = [];
                let curr = current;
                while(curr.parent) {
                    path.push({x: curr.c * cellW + cellW/2, y: curr.r * cellW + cellW/2});
                    curr = curr.parent;
                }
                path.push({x: startX, y: startY});
                return path.reverse();
            }
            
            openList.splice(lowestIdx, 1);
            closedList.add(`${current.r},${current.c}`);
            
            const neighbors = [];
            if(current.r > 0) neighbors.push(grid[current.r-1][current.c]);
            if(current.r < rows-1) neighbors.push(grid[current.r+1][current.c]);
            if(current.c > 0) neighbors.push(grid[current.r][current.c-1]);
            if(current.c < cols-1) neighbors.push(grid[current.r][current.c+1]);
            
            // Diagonals (optional, makes paths look more natural)
            if(current.r > 0 && current.c > 0) neighbors.push(grid[current.r-1][current.c-1]);
            if(current.r > 0 && current.c < cols-1) neighbors.push(grid[current.r-1][current.c+1]);
            if(current.r < rows-1 && current.c > 0) neighbors.push(grid[current.r+1][current.c-1]);
            if(current.r < rows-1 && current.c < cols-1) neighbors.push(grid[current.r+1][current.c+1]);

            for(let n of neighbors) {
                if(n.impassable || closedList.has(`${n.r},${n.c}`)) continue;
                
                // Heuristic to nearest exit
                let minDist = Infinity;
                for(let e of exits) {
                    // distance formula
                    let d = Math.sqrt(Math.pow(e.r - n.r, 2) + Math.pow(e.c - n.c, 2));
                    if(d < minDist) minDist = d;
                }
                
                let gScore = current.g + (n.r !== current.r && n.c !== current.c ? 1.414 : 1);
                let gScoreIsBest = false;
                
                if(!openList.includes(n)) {
                    gScoreIsBest = true;
                    n.h = minDist;
                    openList.push(n);
                } else if(gScore < n.g) {
                    gScoreIsBest = true;
                }
                
                if(gScoreIsBest) {
                    n.parent = current;
                    n.g = gScore;
                    n.f = n.g + n.h;
                }
            }
        }
        return null;
    }
    
    function resetView(full = true) {
        const existingResult = document.getElementById('result-svg');
        if (existingResult) existingResult.remove();
        
        interactiveSvg.classList.remove('hidden');
        annotationLayer.style.backgroundColor = 'transparent';
        legend.classList.add('hidden');
        analysisDetails.classList.add('hidden');
        resetBtn.classList.add('hidden');
        blueprintImg.style.filter = 'none';
        
        if (full) {
            userLoc = null;
            customDangerZones = [];
            redrawInteractive();
            crisisSelect.value = "";
            checkReadiness();
        }
    }
});
