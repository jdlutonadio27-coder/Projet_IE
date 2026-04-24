const { useEffect, useMemo, useState } = React;

const realStats = {
  costItemCount: JSON.parse(document.getElementById("cost-item-count").textContent),
  estimateCount: JSON.parse(document.getElementById("estimate-count").textContent),
  latestEstimates: JSON.parse(document.getElementById("latest-estimates").textContent),
  catalogPreview: JSON.parse(document.getElementById("catalog-preview").textContent),
};

const INITIAL_DOMAINS = [
  {
    id: "villa",
    label: "Villa residentielle",
    skill: "Estimation villa, gros oeuvre, finitions premium, facade et amenagement exterieur.",
    opening: "Je peux vous aider a estimer une villa. Donnez-moi la surface, la ville et le niveau de finition.",
  },
  {
    id: "immeuble",
    label: "Immeuble collectif",
    skill: "Chiffrage R+2 a R+8, lots techniques, parties communes et cadence chantier.",
    opening: "Je suis configure pour un immeuble collectif. Voulez-vous partir sur du logement, du mixte ou du bureau ?",
  },
  {
    id: "commerce",
    label: "Commerce et bureaux",
    skill: "Amenagement commercial, lots techniques, cloisons, reseaux et second oeuvre.",
    opening: "Je peux cadrer un projet commercial ou bureau. Quel type de local souhaitez-vous amenager ?",
  },
  {
    id: "medical",
    label: "Clinique et sante",
    skill: "Contraintes techniques, zones steriles, reseaux specifiques et lots CVC.",
    opening: "Je peux simuler une estimation sante. Quelle surface et quel type d'activite medicale visez-vous ?",
  },
];

const USER_PROJECTS = [
  {
    code: "USR-001",
    name: "Villa Jasmin",
    type: "Villa residentielle",
    city: "Bouskoura",
    status: "Etude initiale",
    budget: "2 850 000 MAD",
    updatedAt: "23 Avril 2026",
  },
  {
    code: "USR-002",
    name: "Showroom Atlas",
    type: "Commerce et bureaux",
    city: "Casablanca",
    status: "Devis en cours",
    budget: "1 340 000 MAD",
    updatedAt: "20 Avril 2026",
  },
];

const INITIAL_CHAT_MESSAGES = [
  {
    id: 1,
    author: "assistant",
    text: "Choisissez d'abord un domaine pour me donner le bon contexte metier.",
  },
];

function normalizeCatalogItem(item) {
  return {
    ...item,
    price: item.price || (typeof item.unit_price === "string" ? item.unit_price : String(item.unit_price)),
    category: item.category || item.category__name,
  };
}

function getCookie(name) {
  const cookieValue = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return cookieValue ? decodeURIComponent(cookieValue.split("=")[1]) : "";
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCookie("csrftoken"),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Une erreur est survenue.");
  }
  return data;
}

function MetricCard({ label, value, detail }) {
  return (
    <div className="metric-card">
      <span className="eyebrow">{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  );
}

function AdminUsersPanel({
  users,
  newUser,
  onUserChange,
  onCreateUser,
  onDeleteUser,
  adminError,
  adminSuccess,
}) {
  return (
    <section className="panel-card">
      <span className="eyebrow">Administration</span>
      <h3>Utilisateurs</h3>
      <p>L'administrateur peut creer et supprimer des comptes depuis cet espace unique.</p>

      {adminError && <p className="login-error">{adminError}</p>}
      {adminSuccess && <p className="success-text">{adminSuccess}</p>}

      <div className="mini-list">
        {users.map((user) => (
          <div key={user.id} className="mini-list-item">
            <div>
              <strong>{user.full_name}</strong>
              <p>{user.username} - {user.role}</p>
            </div>
            <div className="user-actions">
              <span className="status-pill">{user.status}</span>
              <button className="danger-btn" type="button" onClick={() => onDeleteUser(user.id)}>
                Virer
              </button>
            </div>
          </div>
        ))}
      </div>

      <form className="inline-form user-create-form" onSubmit={onCreateUser}>
        <input
          type="text"
          placeholder="Nom complet"
          value={newUser.fullName}
          onChange={(event) => onUserChange("fullName", event.target.value)}
        />
        <input
          type="text"
          placeholder="Nom d'utilisateur"
          value={newUser.username}
          onChange={(event) => onUserChange("username", event.target.value)}
        />
        <input
          type="password"
          placeholder="Mot de passe"
          value={newUser.password}
          onChange={(event) => onUserChange("password", event.target.value)}
        />
        <select
          value={newUser.role}
          onChange={(event) => onUserChange("role", event.target.value)}
        >
          <option value="Utilisateur">Utilisateur</option>
          <option value="Administrateur">Administrateur</option>
        </select>
        <button className="primary-btn form-btn" type="submit">Creer</button>
      </form>
    </section>
  );
}

function AdminMaterialsPanel({
  materials,
  newMaterial,
  onMaterialChange,
  onCreateMaterial,
  materialError,
  materialSuccess,
}) {
  return (
    <section className="panel-card">
      <span className="eyebrow">Base de prix</span>
      <h3>Materiaux et tarifs</h3>
      <p>L'administrateur peut ajouter des materiaux et les enregistrer directement dans la base.</p>

      {materialError && <p className="login-error">{materialError}</p>}
      {materialSuccess && <p className="success-text">{materialSuccess}</p>}

      <div className="table-shell compact-table">
        <table>
          <thead>
            <tr>
              <th>Materiau</th>
              <th>Categorie</th>
              <th>Prix</th>
              <th>Unite</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {materials.map((material) => (
              <tr key={material.id ?? `${material.name}-${material.category}`}>
                <td>{material.name}</td>
                <td>{material.category}</td>
                <td>{material.price} MAD</td>
                <td>{material.unit}</td>
                <td>{material.item_type || "material"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="inline-form material-create-form" onSubmit={onCreateMaterial}>
        <input
          type="text"
          placeholder="Nom du materiau"
          value={newMaterial.name}
          onChange={(event) => onMaterialChange("name", event.target.value)}
        />
        <input
          type="text"
          placeholder="Categorie"
          value={newMaterial.category}
          onChange={(event) => onMaterialChange("category", event.target.value)}
        />
        <input
          type="text"
          placeholder="Prix"
          value={newMaterial.price}
          onChange={(event) => onMaterialChange("price", event.target.value)}
        />
        <input
          type="text"
          placeholder="Unite"
          value={newMaterial.unit}
          onChange={(event) => onMaterialChange("unit", event.target.value)}
        />
        <select
          value={newMaterial.itemType}
          onChange={(event) => onMaterialChange("itemType", event.target.value)}
        >
          <option value="material">Materiau</option>
          <option value="labor">Main d'oeuvre</option>
          <option value="equipment">Equipement</option>
          <option value="service">Service</option>
        </select>
        <button className="primary-btn form-btn" type="submit">Ajouter</button>
      </form>
    </section>
  );
}

function UserProjectsPanel({ projects }) {
  return (
    <section className="panel-card">
      <span className="eyebrow">Mes projets</span>
      <h3>Historique utilisateur</h3>
      <div className="project-list">
        {projects.map((project) => (
          <article className="history-card" key={project.code}>
            <div className="history-head">
              <div>
                <span className="eyebrow">{project.code}</span>
                <strong>{project.name}</strong>
              </div>
              <span className="status-pill">{project.status}</span>
            </div>
            <p>{project.type} - {project.city}</p>
            <div className="history-meta">
              <span>{project.budget}</span>
              <span>Mise a jour: {project.updatedAt}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ProjectFormPanel({ formState, onFormChange, onFormSubmit }) {
  return (
    <section className="panel-card">
      <span className="eyebrow">Nouveau besoin</span>
      <h3>Formulaire de projet</h3>
      <p>L'utilisateur peut remplir un brief structure pour preparer un futur chiffrage assiste.</p>
      <form className="brief-form" onSubmit={onFormSubmit}>
        <input
          type="text"
          placeholder="Nom du projet"
          value={formState.name}
          onChange={(event) => onFormChange("name", event.target.value)}
        />
        <input
          type="text"
          placeholder="Ville"
          value={formState.city}
          onChange={(event) => onFormChange("city", event.target.value)}
        />
        <select
          value={formState.type}
          onChange={(event) => onFormChange("type", event.target.value)}
        >
          <option value="Villa residentielle">Villa residentielle</option>
          <option value="Immeuble collectif">Immeuble collectif</option>
          <option value="Commerce et bureaux">Commerce et bureaux</option>
          <option value="Clinique et sante">Clinique et sante</option>
        </select>
        <input
          type="text"
          placeholder="Surface en m2"
          value={formState.surface}
          onChange={(event) => onFormChange("surface", event.target.value)}
        />
        <textarea
          rows="4"
          placeholder="Decrivez votre besoin"
          value={formState.description}
          onChange={(event) => onFormChange("description", event.target.value)}
        />
        <button className="primary-btn form-btn" type="submit">Enregistrer le brief</button>
      </form>
    </section>
  );
}

function ChatbotPanel({
  domains,
  selectedDomainId,
  onSelectDomain,
  messages,
  draftMessage,
  onDraftMessage,
  onSendMessage,
}) {
  const selectedDomain = domains.find((domain) => domain.id === selectedDomainId);

  return (
    <section className="panel-card chatbot-panel">
      <span className="eyebrow">Assistant de demonstration</span>
      <h3>Chatbot sans IA</h3>
      <p>Le choix du domaine simule les skills que vous donnerez plus tard a l'IA.</p>

      <div className="domain-grid">
        {domains.map((domain) => (
          <button
            key={domain.id}
            className={selectedDomainId === domain.id ? "domain-card is-active" : "domain-card"}
            onClick={() => onSelectDomain(domain.id)}
            type="button"
          >
            <strong>{domain.label}</strong>
            <span>{domain.skill}</span>
          </button>
        ))}
      </div>

      {selectedDomain && (
        <div className="skill-banner">
          <strong>Skill actif</strong>
          <p>{selectedDomain.skill}</p>
        </div>
      )}

      <div className="chat-shell">
        {messages.map((message) => (
          <div
            key={message.id}
            className={message.author === "assistant" ? "chat-bubble assistant" : "chat-bubble user"}
          >
            {message.text}
          </div>
        ))}
      </div>

      <form className="chat-form" onSubmit={onSendMessage}>
        <input
          type="text"
          placeholder="Ex: Je veux une villa de 220 m2 a Casablanca"
          value={draftMessage}
          onChange={(event) => onDraftMessage(event.target.value)}
        />
        <button className="primary-btn form-btn" type="submit">Envoyer</button>
      </form>
    </section>
  );
}

function LoginScreen({
  loginForm,
  registerForm,
  loginError,
  registerError,
  registerSuccess,
  onLoginChange,
  onRegisterChange,
  onLoginSubmit,
  onRegisterSubmit,
}) {
  return (
    <div className="login-shell">
      <section className="login-hero login-hero-wide">
        <div className="login-copy">
          <span className="eyebrow">Estimateur BTP</span>
          <h1>Un seul espace de connexion pour l'admin et les utilisateurs.</h1>
          <p>
            L'admin gere les utilisateurs et les prix. Les utilisateurs creent leur compte
            directement depuis l'accueil, se connectent, lancent un projet et testent
            un chatbot de demonstration guide par domaine.
          </p>

          <div className="login-highlights">
            <div className="login-highlight">
              <strong>{realStats.costItemCount} postes de cout</strong>
              <span>Catalogue deja present dans SQLite.</span>
            </div>
            <div className="login-highlight">
              <strong>{realStats.estimateCount} estimations</strong>
              <span>Socle de donnees pret pour la suite du produit.</span>
            </div>
          </div>
        </div>

        <div className="login-stack">
          <div className="login-card">
            <div className="login-card-head">
              <span className="eyebrow">Connexion</span>
              <h2>Entrer dans le portail</h2>
              <p>Le role est determine automatiquement selon le compte utilise.</p>
            </div>

            <form className="login-form" onSubmit={onLoginSubmit}>
              <label>
                <span>Nom d'utilisateur</span>
                <input
                  type="text"
                  value={loginForm.username}
                  onChange={(event) => onLoginChange("username", event.target.value)}
                />
              </label>

              <label>
                <span>Mot de passe</span>
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(event) => onLoginChange("password", event.target.value)}
                />
              </label>

              {loginError && <p className="login-error">{loginError}</p>}
              <button className="primary-btn login-btn" type="submit">Se connecter</button>
            </form>
          </div>

          <div className="login-card">
            <div className="login-card-head">
              <span className="eyebrow">Inscription</span>
              <h2>Creer un utilisateur</h2>
              <p>La creation se fait en base de donnees et le nouveau compte pourra se connecter ensuite.</p>
            </div>

            <form className="login-form" onSubmit={onRegisterSubmit}>
              <label>
                <span>Nom complet</span>
                <input
                  type="text"
                  value={registerForm.fullName}
                  onChange={(event) => onRegisterChange("fullName", event.target.value)}
                />
              </label>

              <label>
                <span>Nom d'utilisateur</span>
                <input
                  type="text"
                  value={registerForm.username}
                  onChange={(event) => onRegisterChange("username", event.target.value)}
                />
              </label>

              <label>
                <span>Mot de passe</span>
                <input
                  type="password"
                  value={registerForm.password}
                  onChange={(event) => onRegisterChange("password", event.target.value)}
                />
              </label>

              {registerError && <p className="login-error">{registerError}</p>}
              {registerSuccess && <p className="success-text">{registerSuccess}</p>}
              <button className="secondary-btn login-btn" type="submit">Creer le compte</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: "admin", password: "admin" });
  const [registerForm, setRegisterForm] = useState({ fullName: "", username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState("");
  const [adminTab, setAdminTab] = useState("dashboard");
  const [userTab, setUserTab] = useState("projects");
  const [users, setUsers] = useState([]);
  const [materials, setMaterials] = useState(() =>
    realStats.catalogPreview.map((item, index) => ({
      id: `preview-${index}`,
      ...normalizeCatalogItem(item),
      item_type: item.item_type,
      unit: item.unit,
    }))
  );
  const [adminError, setAdminError] = useState("");
  const [adminSuccess, setAdminSuccess] = useState("");
  const [newUser, setNewUser] = useState({ fullName: "", username: "", password: "", role: "Utilisateur" });
  const [materialError, setMaterialError] = useState("");
  const [materialSuccess, setMaterialSuccess] = useState("");
  const [newMaterial, setNewMaterial] = useState({
    name: "",
    category: "",
    price: "",
    unit: "",
    itemType: "material",
  });
  const [projects, setProjects] = useState(USER_PROJECTS);
  const [projectForm, setProjectForm] = useState({
    name: "",
    city: "",
    type: "Villa residentielle",
    surface: "",
    description: "",
  });
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT_MESSAGES);
  const [draftMessage, setDraftMessage] = useState("");

  useEffect(() => {
    async function loadSession() {
      try {
        const data = await apiFetch("/api/session/me/", { method: "GET" });
        setSession(data.authenticated ? data.user : null);
      } catch (error) {
        setSession(null);
      } finally {
        setLoadingSession(false);
      }
    }
    loadSession();
  }, []);

  useEffect(() => {
    async function loadAdminData() {
      if (!session || session.role !== "admin") {
        setUsers([]);
        return;
      }
      try {
        const [usersData, materialsData] = await Promise.all([
          apiFetch("/api/admin/users/", { method: "GET" }),
          apiFetch("/api/admin/materials/", { method: "GET" }),
        ]);
        setUsers(usersData.users);
        setMaterials(materialsData.materials.map(normalizeCatalogItem));
      } catch (error) {
        setAdminError(error.message);
      }
    }
    loadAdminData();
  }, [session]);

  const dashboardMetrics = useMemo(() => {
    return {
      admin: [
        { label: "Utilisateurs", value: `${users.length}`, detail: "Comptes reels charges depuis la base." },
        { label: "Materiaux", value: `${materials.length}`, detail: "Catalogue de reference mis a jour depuis le portail." },
        { label: "Estimations", value: `${realStats.estimateCount}`, detail: "Historique exploitable dans le socle produit." },
        { label: "Portail", value: "Actif", detail: "Gestion centralisee des acces et des couts." },
      ],
      user: [
        { label: "Mes projets", value: `${projects.length}`, detail: "Projets consultables depuis l'espace utilisateur." },
        { label: "Domaines chatbot", value: `${INITIAL_DOMAINS.length}`, detail: "Selection de skill avant l'echange conversationnel." },
        { label: "Catalogue visible", value: `${materials.length || realStats.costItemCount}`, detail: "Base de reference pour le futur moteur d'estimation." },
        { label: "Mode actuel", value: "Sans IA", detail: "Chatbot de demonstration pour illustrer le flux produit." },
      ],
    };
  }, [users.length, materials.length, projects.length]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    try {
      const data = await apiFetch("/api/session/login/", {
        method: "POST",
        body: JSON.stringify(loginForm),
      });
      setSession(data.user);
    } catch (error) {
      setLoginError(error.message);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setRegisterError("");
    setRegisterSuccess("");
    try {
      await apiFetch("/api/register/", {
        method: "POST",
        body: JSON.stringify({
          full_name: registerForm.fullName,
          username: registerForm.username,
          password: registerForm.password,
        }),
      });
      setRegisterSuccess("Compte cree avec succes. Vous pouvez maintenant vous connecter.");
      setRegisterForm({ fullName: "", username: "", password: "" });
    } catch (error) {
      setRegisterError(error.message);
    }
  }

  async function handleLogout() {
    await apiFetch("/api/session/logout/", { method: "POST", body: JSON.stringify({}) });
    setSession(null);
    setUsers([]);
  }

  async function refreshUsers() {
    const data = await apiFetch("/api/admin/users/", { method: "GET" });
    setUsers(data.users);
  }

  async function refreshMaterials() {
    const data = await apiFetch("/api/admin/materials/", { method: "GET" });
    setMaterials(data.materials.map(normalizeCatalogItem));
  }

  async function handleCreateUser(event) {
    event.preventDefault();
    setAdminError("");
    setAdminSuccess("");
    try {
      await apiFetch("/api/admin/users/", {
        method: "POST",
        body: JSON.stringify({
          full_name: newUser.fullName,
          username: newUser.username,
          password: newUser.password,
          role: newUser.role,
        }),
      });
      await refreshUsers();
      setNewUser({ fullName: "", username: "", password: "", role: "Utilisateur" });
      setAdminSuccess("Utilisateur cree dans la base de donnees.");
    } catch (error) {
      setAdminError(error.message);
    }
  }

  async function handleDeleteUser(userId) {
    setAdminError("");
    setAdminSuccess("");
    try {
      await apiFetch(`/api/admin/users/${userId}/`, { method: "DELETE" });
      await refreshUsers();
      setAdminSuccess("Utilisateur supprime.");
    } catch (error) {
      setAdminError(error.message);
    }
  }

  async function handleCreateMaterial(event) {
    event.preventDefault();
    setMaterialError("");
    setMaterialSuccess("");
    try {
      await apiFetch("/api/admin/materials/", {
        method: "POST",
        body: JSON.stringify({
          name: newMaterial.name,
          category: newMaterial.category,
          price: newMaterial.price,
          unit: newMaterial.unit,
          item_type: newMaterial.itemType,
        }),
      });
      await refreshMaterials();
      setNewMaterial({
        name: "",
        category: "",
        price: "",
        unit: "",
        itemType: "material",
      });
      setMaterialSuccess("Materiau ajoute dans la base de donnees.");
    } catch (error) {
      setMaterialError(error.message);
    }
  }

  function handleProjectFormSubmit(event) {
    event.preventDefault();
    if (!projectForm.name.trim() || !projectForm.city.trim()) {
      return;
    }
    setProjects((current) => [
      {
        code: `USR-00${current.length + 1}`,
        name: projectForm.name.trim(),
        type: projectForm.type,
        city: projectForm.city.trim(),
        status: "Brief cree",
        budget: "Estimation en preparation",
        updatedAt: "Aujourd'hui",
      },
      ...current,
    ]);
    setProjectForm({
      name: "",
      city: "",
      type: "Villa residentielle",
      surface: "",
      description: "",
    });
    setUserTab("projects");
  }

  function handleSelectDomain(domainId) {
    const domain = INITIAL_DOMAINS.find((item) => item.id === domainId);
    setSelectedDomainId(domainId);
    if (!domain) {
      return;
    }
    setChatMessages([
      ...INITIAL_CHAT_MESSAGES,
      { id: 2, author: "assistant", text: domain.opening },
    ]);
  }

  function handleSendMessage(event) {
    event.preventDefault();
    if (!draftMessage.trim()) {
      return;
    }
    const domain = INITIAL_DOMAINS.find((item) => item.id === selectedDomainId);
    const userMessage = { id: Date.now(), author: "user", text: draftMessage.trim() };
    const assistantReply = {
      id: Date.now() + 1,
      author: "assistant",
      text: domain
        ? `Mode ${domain.label} actif. Pour le MVP, je peux collecter la surface, la ville, le niveau de finition et la typologie, puis transmettre ces informations au moteur de chiffrage.`
        : "Choisissez d'abord un domaine afin de charger le bon skill metier pour ce chatbot de demonstration.",
    };
    setChatMessages((current) => [...current, userMessage, assistantReply]);
    setDraftMessage("");
  }

  if (loadingSession) {
    return <div className="loading-screen">Chargement du portail...</div>;
  }

  if (!session) {
    return (
      <LoginScreen
        loginForm={loginForm}
        registerForm={registerForm}
        loginError={loginError}
        registerError={registerError}
        registerSuccess={registerSuccess}
        onLoginChange={(field, value) => setLoginForm((current) => ({ ...current, [field]: value }))}
        onRegisterChange={(field, value) => setRegisterForm((current) => ({ ...current, [field]: value }))}
        onLoginSubmit={handleLogin}
        onRegisterSubmit={handleRegister}
      />
    );
  }

  const isAdmin = session.role === "admin";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-block">
            <span className="brand-mark">IE</span>
            <div>
              <p className="brand-kicker">Construction Cost Studio</p>
              <h1>Estimateur BTP</h1>
            </div>
          </div>

          <div className="profile-chip">
            <strong>{session.full_name}</strong>
            <span>{isAdmin ? "Administrateur" : "Utilisateur"}</span>
          </div>

          <nav className="nav-block">
            {isAdmin ? (
              <>
                <button className={adminTab === "dashboard" ? "nav-link is-active" : "nav-link"} onClick={() => setAdminTab("dashboard")}>Pilotage</button>
                <button className={adminTab === "users" ? "nav-link is-active" : "nav-link"} onClick={() => setAdminTab("users")}>Utilisateurs</button>
                <button className={adminTab === "materials" ? "nav-link is-active" : "nav-link"} onClick={() => setAdminTab("materials")}>Materiaux</button>
              </>
            ) : (
              <>
                <button className={userTab === "projects" ? "nav-link is-active" : "nav-link"} onClick={() => setUserTab("projects")}>Mes projets</button>
                <button className={userTab === "form" ? "nav-link is-active" : "nav-link"} onClick={() => setUserTab("form")}>Formulaire</button>
                <button className={userTab === "chat" ? "nav-link is-active" : "nav-link"} onClick={() => setUserTab("chat")}>Chatbot</button>
              </>
            )}
          </nav>
        </div>

        <div className="sidebar-card">
          <span className="eyebrow">MVP focus</span>
          <strong>{isAdmin ? "Administre la base" : "Prepare ton besoin"}</strong>
          <p>
            {isAdmin
              ? "Ajoutez de vrais utilisateurs, supprimez des comptes et maintenez le catalogue de reference."
              : "Creez un projet, choisissez un domaine metier et testez le parcours conversationnel."}
          </p>
          <button className="logout-btn" onClick={handleLogout}>Se deconnecter</button>
        </div>
      </aside>

      <main className="main-panel">
        <section className="hero-panel">
          <div className="hero-copy">
            <span className="eyebrow">{isAdmin ? "Espace administrateur" : "Espace utilisateur"}</span>
            <h2>
              {isAdmin
                ? "Gerer les utilisateurs, les materiaux et les prix dans un portail unique."
                : "Lancer un projet, discuter avec un chatbot et retrouver vos chiffrages precedents."}
            </h2>
            <p>
              {isAdmin
                ? "Les creations d'utilisateurs et de materiaux passent maintenant par le portail et sont enregistrees dans SQLite."
                : "Le compte utilisateur se connecte au meme portail que l'admin, avec une experience orientee projets et collecte de besoin."}
            </p>
          </div>

          <div className="hero-board">
            {(isAdmin ? dashboardMetrics.admin : dashboardMetrics.user).slice(0, 3).map((metric) => (
              <div className="mini-stat" key={metric.label}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="metrics-grid">
          {(isAdmin ? dashboardMetrics.admin : dashboardMetrics.user).map((metric) => (
            <MetricCard key={metric.label} label={metric.label} value={metric.value} detail={metric.detail} />
          ))}
        </section>

        {isAdmin ? (
          <section className="tabs-panel">
            {adminTab === "dashboard" && (
              <div className="content-grid">
                <section className="panel-card">
                  <span className="eyebrow">Pilotage</span>
                  <h3>Vue d'ensemble</h3>
                  <div className="feed-list">
                    {realStats.latestEstimates.map((estimate, index) => (
                      <div className="feed-item" key={`${estimate.title}-${index}`}>
                        <div>
                          <strong>{estimate.title}</strong>
                          <p>{estimate.client_name} - {estimate.project_location || "Localisation a definir"}</p>
                        </div>
                        <span className="status-pill">{estimate.status}</span>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel-card dark-card">
                  <span className="eyebrow">Role admin</span>
                  <h3>Ce que vous pouvez faire maintenant</h3>
                  <div className="timeline">
                    <div className="timeline-item">
                      <strong>01. Creer des utilisateurs</strong>
                      <p>Depuis la page de connexion ou depuis l'espace admin.</p>
                    </div>
                    <div className="timeline-item">
                      <strong>02. Virer un compte</strong>
                      <p>Suppression directe en base pour nettoyer l'acces au portail.</p>
                    </div>
                    <div className="timeline-item">
                      <strong>03. Preparer la suite</strong>
                      <p>Base propre avant les futurs workflows de devis assiste et IA.</p>
                    </div>
                    <div className="timeline-item">
                      <strong>04. Ajouter des materiaux</strong>
                      <p>Le catalogue de prix se nourrit maintenant depuis cette interface.</p>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {adminTab === "users" && (
              <AdminUsersPanel
                users={users}
                newUser={newUser}
                onUserChange={(field, value) => setNewUser((current) => ({ ...current, [field]: value }))}
                onCreateUser={handleCreateUser}
                onDeleteUser={handleDeleteUser}
                adminError={adminError}
                adminSuccess={adminSuccess}
              />
            )}

            {adminTab === "materials" && (
              <AdminMaterialsPanel
                materials={materials}
                newMaterial={newMaterial}
                onMaterialChange={(field, value) => setNewMaterial((current) => ({ ...current, [field]: value }))}
                onCreateMaterial={handleCreateMaterial}
                materialError={materialError}
                materialSuccess={materialSuccess}
              />
            )}
          </section>
        ) : (
          <section className="tabs-panel">
            {userTab === "projects" && <UserProjectsPanel projects={projects} />}
            {userTab === "form" && (
              <ProjectFormPanel
                formState={projectForm}
                onFormChange={(field, value) => setProjectForm((current) => ({ ...current, [field]: value }))}
                onFormSubmit={handleProjectFormSubmit}
              />
            )}
            {userTab === "chat" && (
              <ChatbotPanel
                domains={INITIAL_DOMAINS}
                selectedDomainId={selectedDomainId}
                onSelectDomain={handleSelectDomain}
                messages={chatMessages}
                draftMessage={draftMessage}
                onDraftMessage={setDraftMessage}
                onSendMessage={handleSendMessage}
              />
            )}
          </section>
        )}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
