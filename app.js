// ====== Helpers ======
function $(sel, root = document){ return root.querySelector(sel); }
function $all(sel, root = document){ return Array.from(root.querySelectorAll(sel)); }

// ====== Year ======
(function setYear(){
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

// ====== Print ======
(function wirePrint(){
  const btn = document.getElementById('printBtn');
  if(!btn) return;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    window.print();
  });
})();

// ====== Drawer (mobile nav) ======
(function drawer(){
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawerOverlay');
  const openBtn = document.getElementById('openDrawer');
  const closeBtn = document.getElementById('closeDrawer');

  if(!drawer || !overlay) return;

  function openDrawer(){
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer(){
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  }

  openBtn?.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  overlay?.addEventListener('click', closeDrawer);

  $all('.drawerLink').forEach(a => a.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
  });
})();

// ====== Nav active highlight (desktop pills) ======
(function navActive(){
  const nav = document.getElementById('navlinks');
  if(!nav) return;

  const linkEls = $all('#navlinks a');
  const sections = linkEls
    .map(a => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if(!sections.length) return;

  const obs = new IntersectionObserver((entries) => {
    const visible = entries
      .filter(e => e.isIntersecting)
      .sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
    if(!visible) return;

    linkEls.forEach(a => a.classList.remove('active'));
    const active = linkEls.find(a => a.getAttribute('href') === `#${visible.target.id}`);
    if(active) active.classList.add('active');
  }, { threshold: [0.22, 0.35, 0.5] });

  sections.forEach(s => obs.observe(s));
})();

// ====== Copy Email ======
(function copyEmail(){
  const copyBtn = document.getElementById('copyEmail');
  const emailText = document.getElementById('emailText');
  const status = document.getElementById('copyStatus');

  if(!copyBtn || !emailText) return;

  async function copyToClipboard(text){
    // Modern API
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  copyBtn.addEventListener('click', async () => {
    const val = (emailText.textContent || '').trim();
    try{
      const ok = await copyToClipboard(val);
      if(status){
        status.textContent = ok ? 'Copied ✅' : 'Copy failed — please copy manually.';
        setTimeout(() => status.textContent = '', 1600);
      }
    } catch {
      if(status){
        status.textContent = 'Copy failed — please copy manually.';
        setTimeout(() => status.textContent = '', 2000);
      }
    }
  });
})();

// ====== Cloud tabs + search ======
(function cloud(){
  const cloudData = {
    azure: {
      title: "Azure Tech Stacks",
      desc: "Compute, networking, storage, databases, DevOps, security, observability, messaging, AI/data.",
      chips: [
        "Virtual Machines","App Service","Functions","Container Apps","AKS","Service Fabric",
        "Virtual Network (VNet)","NSG","Load Balancer","Application Gateway","Front Door","Traffic Manager","Private Endpoints",
        "Blob Storage","File Storage","Queue Storage","Data Lake Storage Gen2",
        "Azure SQL Database","SQL Managed Instance","Cosmos DB","Azure Database for PostgreSQL","Azure Database for MySQL","Azure Cache for Redis",
        "Azure DevOps","GitHub Actions","Azure Pipelines","ARM Templates","Bicep","Terraform",
        "Entra ID (Azure AD)","Managed Identity","Key Vault","RBAC","Defender for Cloud","Conditional Access",
        "Azure Monitor","Application Insights","Log Analytics","Microsoft Sentinel",
        "Service Bus","Event Grid","Event Hubs","Logic Apps","API Management",
        "Azure OpenAI","Azure Machine Learning","Cognitive Services","Synapse Analytics","Databricks"
      ]
    },
    aws: {
      title: "AWS Tech Stacks",
      desc: "Compute, storage, databases, networking, DevOps/IaC, security, monitoring, messaging, AI/ML.",
      chips: [
        "EC2","Lambda","ECS","EKS","Elastic Beanstalk","Fargate",
        "S3","EBS","EFS","Glacier",
        "RDS","Aurora","DynamoDB","ElastiCache","Redshift",
        "VPC","Route 53","CloudFront","Elastic Load Balancing","API Gateway","NAT Gateway",
        "CodePipeline","CodeBuild","CodeDeploy","CloudFormation","Terraform","AWS CDK",
        "IAM","Cognito","KMS","Secrets Manager","WAF","GuardDuty",
        "CloudWatch","X-Ray","CloudTrail",
        "SQS","SNS","EventBridge","Kinesis",
        "SageMaker","Bedrock","Rekognition","Comprehend","Textract"
      ]
    },
    gcp: {
      title: "Google Cloud (GCP) Tech Stacks",
      desc: "Compute, storage, databases, networking, DevOps, security, monitoring, messaging, data & AI.",
      chips: [
        "Compute Engine","App Engine","Cloud Functions","Cloud Run","GKE",
        "Cloud Storage","Filestore","Persistent Disk",
        "Cloud SQL","Firestore","Bigtable","Spanner","Memorystore",
        "VPC","Cloud Load Balancing","Cloud CDN","Cloud Armor",
        "Cloud Build","Cloud Deploy","Artifact Registry","Terraform","Deployment Manager",
        "IAM","Secret Manager","Identity Platform","BeyondCorp",
        "Cloud Monitoring","Cloud Logging","Error Reporting",
        "Pub/Sub","Dataflow",
        "Vertex AI","BigQuery","Dataproc","AI Platform"
      ]
    }
  };

  let activeCloud = "azure";

  const tabs = $all(".tab");
  const chipsEl = document.getElementById("cloudChips");
  const titleEl = document.getElementById("cloudTitle");
  const descEl  = document.getElementById("cloudDesc");
  const countEl = document.getElementById("cloudCount");
  const searchEl = document.getElementById("cloudSearch");
  const clearBtn = document.getElementById("clearSearch");

  if(!tabs.length || !chipsEl || !titleEl || !descEl || !countEl || !searchEl || !clearBtn) return;

  function renderCloud() {
    const data = cloudData[activeCloud];
    titleEl.textContent = data.title;
    descEl.textContent = data.desc;

    const q = (searchEl.value || "").trim().toLowerCase();
    const filtered = data.chips.filter(x => x.toLowerCase().includes(q));

    chipsEl.innerHTML = filtered.map(x => `<span class="chip">${x}</span>`).join("");
    countEl.textContent = `${filtered.length} service(s) shown${q ? " (filtered)" : ""}.`;
  }

  tabs.forEach(t => {
    t.addEventListener("click", () => {
      tabs.forEach(x => x.classList.remove("active"));
      t.classList.add("active");
      activeCloud = t.dataset.cloud || "azure";
      renderCloud();
    });
  });

  searchEl.addEventListener("input", renderCloud);
  clearBtn.addEventListener("click", () => { searchEl.value = ""; renderCloud(); });

  renderCloud();
})();
