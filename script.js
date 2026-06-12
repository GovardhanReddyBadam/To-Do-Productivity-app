const STORAGE_KEY = "todo.tasks.v1";

let tasks = [];

const el = (id) => document.getElementById(id);

function uid() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
}

/* =========================
   STORAGE
========================= */

function load() {
    try {
        tasks = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        ) || [];
    } catch {
        tasks = [];
    }
}

function save() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(tasks)
    );
}

/* =========================
   ADD TASK
========================= */

function addTask(e) {

    if (e) e.preventDefault();

    const text = el("task-input").value.trim();

    if (!text) return;

    const newCategory =
        el("new-category").value.trim();

    const category =
        newCategory ||
        el("category-select").value;

    const priority =
        el("priority-select").value;

    const due =
        el("due-input").value;

    const task = {
        id: uid(),
        text,
        completed: false,
        category,
        priority,
        due,
        created: Date.now()
    };

    tasks.unshift(task);

    el("task-input").value = "";
    el("new-category").value = "";
    el("due-input").value = "";
    el("priority-select").value = "";
    el("category-select").value = "";

    save();
    render();
}

/* =========================
   DELETE TASK
========================= */

function removeTask(id) {

    tasks = tasks.filter(
        task => task.id !== id
    );

    save();
    render();
}

/* =========================
   TOGGLE COMPLETE
========================= */

function toggleTask(id) {

    const task =
        tasks.find(t => t.id === id);

    if (!task) return;

    task.completed =
        !task.completed;

    save();
    render();
}

/* =========================
   CLEAR COMPLETED
========================= */

function clearCompleted() {

    tasks = tasks.filter(
        task => !task.completed
    );

    save();
    render();
}

/* =========================
   RENDER TASKS
========================= */

function render() {
	const sortType =
    el("sort-select")?.value ||
    "newest";
    const container = el("tasks");

    container.innerHTML = "";

    const filter =
        document.querySelector(".filter.active")
            ?.dataset.filter || "all";

    const search =
        el("search")
            .value
            .trim()
            .toLowerCase();

    let filtered = tasks.filter(task => {

        if (
            filter === "active" &&
            task.completed
        ) return false;

        if (
            filter === "completed" &&
            !task.completed
        ) return false;

        if (
            search &&
            !task.text
                .toLowerCase()
                .includes(search) &&
            !(task.category || "")
                .toLowerCase()
                .includes(search)
        ) {
            return false;
        }

        return true;
    });

	if(sortType === "newest"){

    filtered.sort(
        (a,b)=>b.created-a.created
    );

}

else if(sortType === "oldest"){

    filtered.sort(
        (a,b)=>a.created-b.created
    );

}

else if(sortType === "priority"){

    const priorityOrder = {
        high:3,
        medium:2,
        low:1
    };

    filtered.sort(
        (a,b)=>
        (priorityOrder[b.priority]||0) -
        (priorityOrder[a.priority]||0)
    );

}

else if(sortType === "category"){

    filtered.sort(
        (a,b)=>
        (a.category||"")
        .localeCompare(
            b.category||""
        )
    );

}

else if(sortType === "due"){

    filtered.sort(
        (a,b)=>
        new Date(a.due||9999999999999) -
        new Date(b.due||9999999999999)
    );

}
    filtered.forEach(task => {

        const li =
            document.createElement("li");

        li.className = "task";
        li.draggable = true;
        li.dataset.id = task.id;

        const handle =
            document.createElement("span");

        handle.className = "handle";
        handle.textContent = "⋮⋮";

        const checkbox =
            document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        checkbox.addEventListener(
            "change",
            () => toggleTask(task.id)
        );

        const title =
            document.createElement("div");

        title.className = "task-title";

        if (task.completed) {
            title.classList.add("completed");
        }

        title.textContent = task.text;

        const meta =
            document.createElement("div");

        meta.className = "meta";

        const parts = [];

        if (task.category)
            parts.push(`📁 ${task.category}`);

        if (task.priority)
            parts.push(`⚡ ${task.priority}`);

        if (task.due)
            parts.push(`📅 ${task.due}`);

        meta.textContent =
            parts.join(" • ");

        const actions =
            document.createElement("div");

        actions.className = "actions";

        const deleteBtn =
            document.createElement("button");

        deleteBtn.className = "delete";

        deleteBtn.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        deleteBtn.addEventListener(
            "click",
            () => removeTask(task.id)
        );

        actions.appendChild(deleteBtn);

        li.append(
            handle,
            checkbox,
            title,
            meta,
            actions
        );

        container.appendChild(li);
    });

    el("no-tasks").style.display =
        filtered.length === 0
            ? "block"
            : "none";

    updateStats();
    attachDragHandlers();
}

/* =========================
   STATS
========================= */

function updateStats() {

    const total =
        tasks.length;

    const completed =
        tasks.filter(
            task => task.completed
        ).length;

    const active =
        total - completed;

    el("total-count").textContent =
        total;

    el("active-count").textContent =
        active;

    el("completed-count").textContent =
        completed;
}

/* =========================
   DRAG & DROP
========================= */

function attachDragHandlers() {

    const taskItems =
        document.querySelectorAll(".task");

    taskItems.forEach(item => {

        item.addEventListener(
            "dragstart",
            () => item.classList.add("dragging")
        );

        item.addEventListener(
            "dragend",
            () => {
                item.classList.remove("dragging");
                save();
            }
        );
    });

    const container =
        el("tasks");

    container.addEventListener(
        "dragover",
        e => {

            e.preventDefault();

            const dragging =
                document.querySelector(
                    ".dragging"
                );

            const afterElement =
                getDragAfterElement(
                    container,
                    e.clientY
                );

            if (!dragging) return;

            if (afterElement == null) {
                container.appendChild(
                    dragging
                );
            } else {
                container.insertBefore(
                    dragging,
                    afterElement
                );
            }
        }
    );
}

function getDragAfterElement(
    container,
    y
) {

    const elements =
        [...container.querySelectorAll(
            ".task:not(.dragging)"
        )];

    return elements.reduce(
        (closest, child) => {

            const box =
                child.getBoundingClientRect();

            const offset =
                y -
                box.top -
                box.height / 2;

            if (
                offset < 0 &&
                offset > closest.offset
            ) {
                return {
                    offset,
                    element: child
                };
            }

            return closest;

        },
        {
            offset:
                Number.NEGATIVE_INFINITY
        }
    ).element;
}

/* =========================
   THEME TOGGLE
========================= */

el("theme-toggle")
.addEventListener(
    "click",
    () => {

        document.body.classList.toggle(
            "dark-mode"
        );

        localStorage.setItem(
            "theme",
            document.body.classList.contains(
                "dark-mode"
            )
        );
    }
);

if (
    localStorage.getItem("theme")
    === "true"
) {
    document.body.classList.add(
        "dark-mode"
    );
}

/* =========================
   FILTERS
========================= */

document
.querySelectorAll(".filter")
.forEach(button => {

    button.addEventListener(
        "click",
        () => {

            document
                .querySelectorAll(".filter")
                .forEach(btn =>
                    btn.classList.remove(
                        "active"
                    )
                );

            button.classList.add(
                "active"
            );

            render();
        }
    );
});

/* =========================
   SEARCH
========================= */

el("search")
.addEventListener(
    "input",
    render
);

/* =========================
   SORT
========================= */

el("sort-select")
.addEventListener(
    "change",
    render
);

/* =========================
   EVENTS
========================= */

el("task-form")
.addEventListener(
    "submit",
    addTask
);

el("clear-btn")
.addEventListener(
    "click",
    clearCompleted
);

/* =========================
   INIT
========================= */

load();
render();