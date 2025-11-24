// Módulo para leer y procesar grafos

class GraphReader {
    constructor() {
        this.graphData = {
            procesos: [],
            recursos: [],
            solicitudes: [],
            asignaciones: []
        };
    }

    // Parsea el texto de entrada y extrae la información del grafo
    parseGraphText(text) {
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        
        let currentSection = null;
        const graph = {
            procesos: [],
            recursos: [],
            solicitudes: [],
            asignaciones: []
        };

        for (const line of lines) {
            const upperLine = line.toUpperCase();
            
            // Detectar secciones
            if (upperLine.startsWith('PROCESOS:')) {
                currentSection = 'procesos';
                const procesos = line.substring(9).trim().split(',').map(p => p.trim());
                graph.procesos = procesos.filter(p => p.length > 0);
            } else if (upperLine.startsWith('RECURSOS:')) {
                currentSection = 'recursos';
                const recursos = line.substring(9).trim().split(',').map(r => r.trim());
                graph.recursos = recursos.filter(r => r.length > 0);
            } else if (upperLine.startsWith('SOLICITUDES:')) {
                currentSection = 'solicitudes';
            } else if (upperLine.startsWith('ASIGNACIONES:')) {
                currentSection = 'asignaciones';
            } else if (line.includes('->')) {
                // Parsear flecha: "P1 -> R1" o "R1 -> P2"
                const parts = line.split('->').map(p => p.trim());
                if (parts.length === 2) {
                    const desde = parts[0];
                    const hacia = parts[1];
                    
                    if (currentSection === 'solicitudes') {
                        graph.solicitudes.push({ desde, hacia });
                    } else if (currentSection === 'asignaciones') {
                        graph.asignaciones.push({ desde, hacia });
                    }
                }
            }
        }

        this.graphData = graph;
        return graph;
    }

    // Detecta ciclos en el grafo usando DFS (Depth-First Search)
    detectCycles() {
        const graph = this.buildGraph();
        const visited = new Set();
        const recStack = new Set();
        const cycles = [];

        // DFS para cada nodo
        for (const node of Object.keys(graph)) {
            if (!visited.has(node)) {
                this.dfs(node, graph, visited, recStack, [], cycles);
            }
        }

        return cycles;
    }

    // Construye un grafo dirigido desde los datos
    buildGraph() {
        const graph = {};
        
        // Agregar todos los nodos
        [...this.graphData.procesos, ...this.graphData.recursos].forEach(node => {
            graph[node] = [];
        });

        // Agregar solicitudes (proceso -> recurso)
        this.graphData.solicitudes.forEach(edge => {
            if (!graph[edge.desde]) graph[edge.desde] = [];
            graph[edge.desde].push(edge.hacia);
        });

        // Agregar asignaciones (recurso -> proceso)
        this.graphData.asignaciones.forEach(edge => {
            if (!graph[edge.desde]) graph[edge.desde] = [];
            graph[edge.desde].push(edge.hacia);
        });

        return graph;
    }

    // DFS recursivo para detectar ciclos
    dfs(node, graph, visited, recStack, path, cycles) {
        visited.add(node);
        recStack.add(node);
        path.push(node);

        if (graph[node]) {
            for (const neighbor of graph[node]) {
                if (!visited.has(neighbor)) {
                    this.dfs(neighbor, graph, visited, recStack, path, cycles);
                } else if (recStack.has(neighbor)) {
                    // Ciclo detectado
                    const cycleStart = path.indexOf(neighbor);
                    const cycle = path.slice(cycleStart).concat(neighbor);
                    cycles.push(cycle);
                }
            }
        }

        recStack.delete(node);
        path.pop();
    }

    // Genera el SVG del grafo dinámicamente
    generateSVG(containerId) {
        const svg = document.getElementById(containerId);
        if (!svg) return;

        // Limpiar SVG existente (excepto defs)
        const defs = svg.querySelector('defs');
        svg.innerHTML = '';
        if (defs) svg.appendChild(defs);

        const procesos = this.graphData.procesos;
        const recursos = this.graphData.recursos;
        const allNodes = [...procesos, ...recursos];
        
        if (allNodes.length === 0) {
            svg.innerHTML = '<text x="400" y="250" text-anchor="middle" fill="#666">No hay grafo para mostrar</text>';
            return;
        }

        // Calcular posiciones
        const positions = this.calculatePositions(procesos, recursos);
        const viewBox = this.calculateViewBox(positions);
        svg.setAttribute('viewBox', viewBox);

        // Dibujar procesos (círculos)
        procesos.forEach((proc, index) => {
            const pos = positions[proc];
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('id', proc);
            circle.setAttribute('cx', pos.x);
            circle.setAttribute('cy', pos.y);
            circle.setAttribute('r', '40');
            circle.setAttribute('class', 'process');
            circle.setAttribute('data-id', proc);
            svg.appendChild(circle);

            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', pos.x);
            text.setAttribute('y', pos.y + 5);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('class', 'label');
            text.textContent = proc;
            svg.appendChild(text);
        });

        // Dibujar recursos (cuadrados)
        recursos.forEach((res, index) => {
            const pos = positions[res];
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('id', res);
            rect.setAttribute('x', pos.x - 40);
            rect.setAttribute('y', pos.y - 40);
            rect.setAttribute('width', '80');
            rect.setAttribute('height', '80');
            rect.setAttribute('rx', '5');
            rect.setAttribute('class', 'resource');
            rect.setAttribute('data-id', res);
            svg.appendChild(rect);

            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', pos.x);
            text.setAttribute('y', pos.y + 5);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('class', 'label');
            text.textContent = res;
            svg.appendChild(text);
        });

        // Dibujar solicitudes (flechas rojas)
        this.graphData.solicitudes.forEach((edge, index) => {
            const desdePos = positions[edge.desde];
            const haciaPos = positions[edge.hacia];
            const arrowId = `arrow-${edge.desde}-${edge.hacia}`;
            
            const line = this.createArrow(desdePos, haciaPos, arrowId, 'request');
            svg.appendChild(line);
        });

        // Dibujar asignaciones (flechas azules)
        this.graphData.asignaciones.forEach((edge, index) => {
            const desdePos = positions[edge.desde];
            const haciaPos = positions[edge.hacia];
            const arrowId = `arrow-${edge.desde}-${edge.hacia}`;
            
            const line = this.createArrow(desdePos, haciaPos, arrowId, 'assignment');
            svg.appendChild(line);
        });
    }

    // Calcula posiciones para los nodos
    calculatePositions(procesos, recursos) {
        const positions = {};
        const spacing = 200;
        const startX = 150;
        const processY = 150;
        const resourceY = 350;

        // Posicionar procesos en fila superior
        procesos.forEach((proc, index) => {
            positions[proc] = {
                x: startX + (index * spacing),
                y: processY
            };
        });

        // Posicionar recursos en fila inferior
        recursos.forEach((res, index) => {
            positions[res] = {
                x: startX + (index * spacing),
                y: resourceY
            };
        });

        return positions;
    }

    // Calcula el viewBox del SVG
    calculateViewBox(positions) {
        const allPos = Object.values(positions);
        if (allPos.length === 0) return '0 0 800 500';
        
        const xs = allPos.map(p => p.x);
        const ys = allPos.map(p => p.y);
        const minX = Math.min(...xs) - 100;
        const maxX = Math.max(...xs) + 100;
        const minY = Math.min(...ys) - 100;
        const maxY = Math.max(...ys) + 100;
        
        return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
    }

    // Crea una flecha SVG
    createArrow(desde, hacia, id, type) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        
        // Calcular punto de inicio y fin (borde del círculo/cuadrado)
        const dx = hacia.x - desde.x;
        const dy = hacia.y - desde.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const offset = 40; // Radio del círculo / mitad del lado del cuadrado
        const ratio = (dist - offset) / dist;
        
        const x1 = desde.x + (dx * ratio);
        const y1 = desde.y + (dy * ratio);
        const x2 = hacia.x - (dx * ratio);
        const y2 = hacia.y - (dy * ratio);
        
        line.setAttribute('id', id);
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        
        if (type === 'request') {
            line.setAttribute('class', 'arrow-request');
            line.setAttribute('stroke', '#ff6b6b');
            line.setAttribute('marker-end', 'url(#arrowhead-request)');
        } else {
            line.setAttribute('class', 'arrow-assignment');
            line.setAttribute('stroke', '#4ecdc4');
            line.setAttribute('marker-end', 'url(#arrowhead-assignment)');
        }
        
        line.setAttribute('stroke-width', '3');
        
        return line;
    }

    // Resalta un ciclo específico
    highlightCycle(cycle) {
        // Resetear primero
        this.resetHighlight();
        
        // Resaltar nodos del ciclo
        cycle.forEach(node => {
            const element = document.getElementById(node);
            if (element) {
                element.classList.add('highlight');
            }
        });

        // Resaltar flechas del ciclo
        for (let i = 0; i < cycle.length - 1; i++) {
            const desde = cycle[i];
            const hacia = cycle[i + 1];
            const arrowId = `arrow-${desde}-${hacia}`;
            const arrow = document.getElementById(arrowId);
            
            if (arrow) {
                arrow.classList.add('highlight');
                arrow.setAttribute('marker-end', 'url(#arrowhead-cycle)');
            }
        }
    }

    // Resetea el resaltado
    resetHighlight() {
        document.querySelectorAll('.highlight').forEach(el => {
            el.classList.remove('highlight');
        });
        
        document.querySelectorAll('.arrow-request, .arrow-assignment').forEach(arrow => {
            arrow.classList.remove('highlight');
            const type = arrow.classList.contains('arrow-request') ? 'request' : 'assignment';
            arrow.setAttribute('marker-end', type === 'request' ? 'url(#arrowhead-request)' : 'url(#arrowhead-assignment)');
        });
    }
}

// Exportar para uso global
window.GraphReader = GraphReader;


