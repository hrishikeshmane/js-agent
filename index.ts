import { JobApplicationAgent, UserProfile } from "./job-agent";
import { WorkAuthorizationStatus } from "./types/enums";
import { JobDetails } from "./types/JobDetails";
import { ApplicationResult } from "./types/ApplicationResult";
import "dotenv/config";

// Example user profile
const userProfile: UserProfile = {
  personalInfo: {
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@email.com",
    phone: "+1-555-0123",
    address: {
      street: "123 Main St",
      city: "San Francisco",
      state: "CA",
      zipCode: "94105",
      country: "United States",
    },
    workAuthorization: WorkAuthorizationStatus.AUTHORIZED,
    // resumePath: "./documents/resume.pdf",
    portfolioUrl: "https://johndoe.dev",
  },
  workExperience: [
    {
      company: "Tech Corp",
      position: "Senior Software Engineer",
      startDate: new Date("2022-01-01"),
      endDate: undefined,
      description: "Full-stack development with React, Node.js, and AWS",
      current: true,
    },
    {
      company: "StartupXYZ",
      position: "Software Engineer",
      startDate: new Date("2019-06-01"),
      endDate: new Date("2021-12-31"),
      description: "Frontend development with React and TypeScript",
      current: false,
    },
  ],
  education: [
    {
      institution: "Stanford University",
      degree: "Bachelor of Science",
      field: "Computer Science",
      graduationDate: new Date("2019-05-01"),
      gpa: 3.8,
    },
  ],
  skills: [
    "JavaScript",
    "React",
    "Node.js",
    "Python",
    "AWS",
    "Docker",
    "TypeScript",
  ],
  //   preferences: {
  //     desiredSalary: 150000,
  //     availableStartDate: new Date("2024-02-01"),
  //     willingToRelocate: true,
  //     remoteWorkPreference: true,
  //   },
};

// Example job details
const jobDetails: JobDetails = {
  id: "job123",
  title: "Senior Software Engineer",
  company: "Example Corp",
  location: "San Francisco, CA",
  url: "https://broadcom.wd1.myworkdayjobs.com/en-US/External_Career/job/USA-CA---Promontory-B/Senior-Software-Engineer_R022511/apply/applyManually?q=software+engineer",
  description: "Senior software engineer position...",
  requirements: ["5+ years experience", "React", "Node.js"],
  salary: { min: 120000, max: 160000 },
  remote: true,
  postedDate: new Date(),
};

async function main() {
  console.log("🚀 Starting Job Application Agent...");

  // Check for required environment variables
  //   if (
  //     !process.env.OPENAI_API_KEY ||
  //     !process.env.ANTHROPIC_API_KEY ||
  //     !process.env.GOOGLE_API_KEY
  //   ) {
  //     console.error(
  //       "❌ Error: Please set at least one API key in your .env file:"
  //     );
  //     console.error("   - OPENAI_API_KEY");
  //     console.error("   - ANTHROPIC_API_KEY");
  //     console.error("   - GOOGLE_API_KEY");
  //     process.exit(1);
  //   }

  // Initialize the agent with your preferred model
  const modelProvider = process.env.OPENAI_API_KEY
    ? "openai"
    : process.env.ANTHROPIC_API_KEY
    ? "anthropic"
    : "google";

  console.log(`🤖 Using ${modelProvider} model provider`);

  const agent = new JobApplicationAgent(userProfile, modelProvider as any);

  try {
    console.log("🔧 Initializing browser automation...");
    await agent.initialize();

    console.log("📋 User Profile Summary:");
    console.log(
      `   Name: ${userProfile.personalInfo.firstName} ${userProfile.personalInfo.lastName}`
    );
    console.log(`   Email: ${userProfile.personalInfo.email}`);
    console.log(
      `   Current Role: ${
        userProfile.workExperience.find((exp) => exp.current)?.position || "N/A"
      }`
    );
    console.log(
      `   Skills: ${userProfile.skills.slice(0, 5).join(", ")}${
        userProfile.skills.length > 5 ? "..." : ""
      }`
    );

    console.log("\n🎯 Job Application Target:");
    console.log(`   Position: ${jobDetails.title}`);
    console.log(`   Company: ${jobDetails.company}`);
    console.log(`   Location: ${jobDetails.location}`);
    console.log(`   URL: ${jobDetails.url}`);

    // Apply to the job
    console.log("\n🚀 Starting job application process...");
    const result: ApplicationResult = await agent.applyToJob(
      jobDetails.url,
      jobDetails
    );

    // Display results
    console.log("\n📊 Application Results:");
    console.log("=".repeat(50));

    if (result.success) {
      console.log("✅ Successfully applied to the job!");
      console.log(`📝 Submission ID: ${result.submissionId}`);
      console.log(
        `📋 Completed ${result.fieldsCompleted}/${result.fieldsTotal} fields`
      );
      console.log(
        `⏱️  Duration: ${(result.duration / 1000).toFixed(2)} seconds`
      );
      console.log(`📸 Screenshots taken: ${result.screenshots.length}`);
    } else {
      console.log("❌ Failed to apply to the job");
      console.log(
        `📋 Completed ${result.fieldsCompleted}/${result.fieldsTotal} fields`
      );
      console.log(
        `⏱️  Duration: ${(result.duration / 1000).toFixed(2)} seconds`
      );

      if (result.errors.length > 0) {
        console.log("\n🚨 Errors encountered:");
        result.errors.forEach((error, index) => {
          console.log(`   ${index + 1}. ${error.type}: ${error.message}`);
          if (error.context) {
            console.log(
              `      Context: ${JSON.stringify(error.context, null, 2)}`
            );
          }
        });
      }
    }

    console.log("\n💡 Tips:");
    console.log("   - Make sure your resume file exists at the specified path");
    console.log("   - Update the job URL to a real Workday job posting");
    console.log("   - Customize the user profile with your actual information");
    console.log("   - Test with headless: true for production use");
  } catch (error) {
    console.error("💥 Fatal error:", error);
    process.exit(1);
  } finally {
    console.log("\n🧹 Cleaning up...");
    await agent.close();
    console.log("✨ Done!");
  }
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n👋 Received interrupt signal, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n👋 Received terminate signal, shutting down gracefully...");
  process.exit(0);
});

// Run the application
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { main, userProfile, jobDetails };
