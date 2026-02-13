
const COMPANIES = [
    { name: "Infosys", type: "MNC" }, { name: "TCS", type: "MNC" }, { name: "Wipro", type: "MNC" }, { name: "Accenture", type: "MNC" }, { name: "Capgemini", type: "MNC" },
    { name: "IBM", type: "MNC" }, { name: "Oracle", type: "MNC" }, { name: "SAP", type: "MNC" }, { name: "Dell", type: "MNC" }, { name: "Microsoft", type: "MNC" },
    { name: "Amazon", type: "Product" }, { name: "Flipkart", type: "Product" }, { name: "Swiggy", type: "Product" }, { name: "Razorpay", type: "Product" }, { name: "PhonePe", type: "Product" },
    { name: "Paytm", type: "Product" }, { name: "Zoho", type: "Product" }, { name: "Freshworks", type: "Product" }, { name: "Juspay", type: "Startup" }, { name: "CRED", type: "Startup" },
    { name: "Zepto", type: "Startup" }, { name: "Groww", type: "Startup" }, { name: "Zerodha", type: "Startup" }, { name: "Postman", type: "Product" }, { name: "BrowserStack", type: "Product" },
    { name: "Myntra", type: "Product" }, { name: "Urban Company", type: "Startup" }, { name: "Dream11", type: "Startup" }, { name: "Zomato", type: "Product" }, { name: "Ola", type: "Product" }
];

const ROLES = [
    { title: "SDE Intern", exp: "Fresher" }, { title: "Graduate Engineer Trainee", exp: "Fresher" }, { title: "Frontend Intern", exp: "Fresher" },
    { title: "QA Intern", exp: "Fresher" }, { title: "Data Analyst Intern", exp: "Fresher" },
    { title: "Junior Backend Developer", exp: "0-1" }, { title: "Associate Software Engineer", exp: "0-1" }, { title: "Java Developer", exp: "0-1" },
    { title: "Python Developer", exp: "0-1" }, { title: "React Developer", exp: "1-3" }, { title: "Frontend Engineer", exp: "1-3" },
    { title: "Backend Engineer", exp: "1-3" }, { title: "Full Stack Developer", exp: "1-3" }, { title: "Senior Software Engineer", exp: "3-5" },
    { title: "Tech Lead", exp: "3-5" }
];

const LOCATIONS = ["Bangalore", "Hyderabad", "Pune", "Gurgaon", "Noida", "Chennai", "Mumbai", "Remote"];
const MODES = ["Onsite", "Hybrid", "Remote"];
const SOURCES = ["LinkedIn", "Naukri", "Indeed", "Instahyre"];

const SKILLS_POOL = ["Java", "Python", "React", "Node.js", "SQL", "AWS", "Docker", "Kubernetes", "TypeScript", "JavaScript", "C++", "Spring Boot", "Django", "MongoDB", "Redux"];

const generateJobs = (count) => {
    const jobs = [];
    for (let i = 0; i < count; i++) {
        const companyObj = COMPANIES[Math.floor(Math.random() * COMPANIES.length)];
        const roleObj = ROLES[Math.floor(Math.random() * ROLES.length)];
        const location = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
        // Bias mode towards Hybrid/Onsite for MNCs, Remote for Startups sometimes
        let mode = MODES[Math.floor(Math.random() * MODES.length)];
        if (location === "Remote") mode = "Remote";

        let salary = "";
        if (roleObj.exp === "Fresher") salary = ["₹15k–₹25k/month", "₹20k–₹40k/month", "3–5 LPA", "4–6 LPA"][Math.floor(Math.random() * 4)];
        else if (roleObj.exp === "0-1") salary = ["4–7 LPA", "5–8 LPA", "6–10 LPA", "8–12 LPA"][Math.floor(Math.random() * 4)];
        else if (roleObj.exp === "1-3") salary = ["10–15 LPA", "12–18 LPA", "15–22 LPA", "18–25 LPA"][Math.floor(Math.random() * 4)];
        else salary = ["25–35 LPA", "30–45 LPA", "40–60 LPA"][Math.floor(Math.random() * 3)];

        const skills = [];
        const numSkills = Math.floor(Math.random() * 4) + 3; // 3 to 6 skills
        while (skills.length < numSkills) {
            const skill = SKILLS_POOL[Math.floor(Math.random() * SKILLS_POOL.length)];
            if (!skills.includes(skill)) skills.push(skill);
        }

        jobs.push({
            id: `job-${i + 1}`,
            title: roleObj.title,
            company: companyObj.name,
            location: location,
            mode: mode,
            experience: roleObj.exp,
            skills: skills,
            source: SOURCES[Math.floor(Math.random() * SOURCES.length)],
            postedDaysAgo: Math.floor(Math.random() * 11), // 0-10
            salaryRange: salary,
            applyUrl: "#",
            description: `We are looking for a ${roleObj.title} to join our team at ${companyObj.name}. The ideal candidate should have experience in ${skills.slice(0, 2).join(", ")}. This is a great opportunity to work on cutting-edge technologies and grow your career. Join us to build scalable systems and solve complex problems.`
        });
    }
    // Sort slightly by date (newest first mixed a bit)
    return jobs.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
};

export const JOBS = generateJobs(60);
