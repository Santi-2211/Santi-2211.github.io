// Algoritmo del Avestruz - Simulación de Deadlock

document.addEventListener('DOMContentLoaded', function() {
    const simulateBtn = document.getElementById('simulateBtn');
    const resetBtn = document.getElementById('resetBtn');
    const loadGraphBtn = document.getElementById('loadGraphBtn');
    const loadExampleBtn = document.getElementById('loadExampleBtn');
    const clearGraphBtn = document.getElementById('clearGraphBtn');
    const detectCycleBtn = document.getElementById('detectCycleBtn');
    const graphInput = document.getElementById('graphInput');
    
    // Inicializar lector de grafos
    const graphReader = new GraphReader();
    
    // Cargar grafo por defecto
    const defaultGraph = `PROCESOS: P1, P2, P3
RECURSOS: R1, R2

SOLICITUDES:
P1 -> R1
P2 -> R2

ASIGNACIONES:
R1 -> P2
R2 -> P1`;
    
    graphInput.value = defaultGraph;
    graphReader.parseGraphText(defaultGraph);
    graphReader.generateSVG('graph');
    
    // Elementos del grafo (para compatibilidad con código antiguo)
    const processes = ['P1', 'P2'];
    const resources = ['R1', 'R2'];
    const cycleArrows = [
        'arrow-P1-R1',  // P1 solicita R1
        'arrow-R1-P2',  // R1 asignado a P2
        'arrow-P2-R2',  // P2 solicita R2
        'arrow-R2-P1'   // R2 asignado a P1
    ];
    
    let isHighlighted = false;
    let currentCycles = [];
    
    // Función para resaltar el ciclo de deadlock
    function highlightCycle() {
        if (isHighlighted) return;
        
        isHighlighted = true;
        
        // Resaltar procesos involucrados en el ciclo
        processes.forEach(proc => {
            const element = document.getElementById(proc);
            if (element) {
                element.classList.add('highlight');
            }
        });
        
        // Resaltar recursos involucrados en el ciclo
        resources.forEach(res => {
            const element = document.getElementById(res);
            if (element) {
                element.classList.add('highlight');
            }
        });
        
        // Resaltar todas las flechas del ciclo
        cycleArrows.forEach(arrowId => {
            const arrow = document.getElementById(arrowId);
            if (arrow) {
                arrow.classList.add('highlight');
                // Cambiar el marcador de la flecha a rojo
                arrow.setAttribute('marker-end', 'url(#arrowhead-cycle)');
            }
        });
        
        // Mostrar mensaje
        showMessage('¡Interbloqueo detectado! El ciclo está resaltado en rojo. El Algoritmo del Avestruz simplemente lo ignora.');
    }
    
    // Función para reiniciar el grafo
    function resetGraph() {
        isHighlighted = false;
        
        // Quitar resaltado de procesos
        processes.forEach(proc => {
            const element = document.getElementById(proc);
            if (element) {
                element.classList.remove('highlight');
            }
        });
        
        // Quitar resaltado de recursos
        resources.forEach(res => {
            const element = document.getElementById(res);
            if (element) {
                element.classList.remove('highlight');
            }
        });
        
        // Restaurar flechas
        cycleArrows.forEach((arrowId, index) => {
            const arrow = document.getElementById(arrowId);
            if (arrow) {
                arrow.classList.remove('highlight');
                // Restaurar marcadores originales
                if (index < 2) {
                    // Primeras dos son solicitudes (rojas)
                    arrow.setAttribute('marker-end', 'url(#arrowhead-request)');
                } else {
                    // Últimas dos son asignaciones (azules)
                    arrow.setAttribute('marker-end', 'url(#arrowhead-assignment)');
                }
            }
        });
        
        hideMessage();
    }
    
    // Función para mostrar mensaje
    function showMessage(text) {
        let messageDiv = document.getElementById('message');
        if (!messageDiv) {
            messageDiv = document.createElement('div');
            messageDiv.id = 'message';
            messageDiv.style.cssText = `
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: #ff6b6b;
                color: white;
                padding: 15px 30px;
                border-radius: 50px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                z-index: 1000;
                font-weight: bold;
                text-align: center;
                max-width: 90%;
                animation: slideDown 0.5s ease;
            `;
            document.body.appendChild(messageDiv);
        }
        messageDiv.textContent = text;
        messageDiv.style.display = 'block';
    }
    
    // Función para ocultar mensaje
    function hideMessage() {
        const messageDiv = document.getElementById('message');
        if (messageDiv) {
            messageDiv.style.display = 'none';
        }
    }
    
    // Función para cargar grafo desde texto
    function loadGraph() {
        const text = graphInput.value.trim();
        if (!text) {
            showMessage('Por favor, ingresa un grafo válido');
            return;
        }
        
        try {
            graphReader.parseGraphText(text);
            graphReader.generateSVG('graph');
            graphReader.resetHighlight();
            currentCycles = [];
            showMessage('Grafo cargado correctamente');
            setTimeout(hideMessage, 2000);
        } catch (error) {
            showMessage('Error al cargar el grafo: ' + error.message);
        }
    }
    
    // Función para cargar ejemplo
    function loadExample() {
        graphInput.value = defaultGraph;
        loadGraph();
    }
    
    // Función para limpiar
    function clearGraph() {
        graphInput.value = '';
        const svg = document.getElementById('graph');
        if (svg) {
            const defs = svg.querySelector('defs');
            svg.innerHTML = '';
            if (defs) svg.appendChild(defs);
            svg.innerHTML += '<text x="400" y="250" text-anchor="middle" fill="#666">Grafo limpiado</text>';
        }
        graphReader.resetHighlight();
        currentCycles = [];
    }
    
    // Función para detectar ciclos automáticamente
    function detectCycles() {
        try {
            graphReader.parseGraphText(graphInput.value);
            currentCycles = graphReader.detectCycles();
            
            if (currentCycles.length === 0) {
                showMessage('No se detectaron ciclos (deadlocks) en el grafo');
            } else {
                // Resaltar el primer ciclo encontrado
                graphReader.highlightCycle(currentCycles[0]);
                const cycleStr = currentCycles[0].join(' → ');
                showMessage(`¡Ciclo detectado! ${cycleStr}. Esto es un DEADLOCK.`);
            }
        } catch (error) {
            showMessage('Error al detectar ciclos: ' + error.message);
        }
    }
    
    // Event listeners
    simulateBtn.addEventListener('click', highlightCycle);
    resetBtn.addEventListener('click', resetGraph);
    loadGraphBtn.addEventListener('click', loadGraph);
    loadExampleBtn.addEventListener('click', loadExample);
    clearGraphBtn.addEventListener('click', clearGraph);
    detectCycleBtn.addEventListener('click', detectCycles);
    
    // Agregar estilos de animación para el mensaje
    if (!document.getElementById('messageStyles')) {
        const style = document.createElement('style');
        style.id = 'messageStyles';
        style.textContent = `
            @keyframes slideDown {
                from {
                    opacity: 0;
                    transform: translateX(-50%) translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateX(-50%) translateY(0);
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Log de información
    console.log('Algoritmo del Avestruz - Aplicación cargada');
    console.log('Ciclo de deadlock: P1→R1→P2→R2→P1');
    console.log('GraphReader inicializado - Listo para leer grafos');
});


