import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import {
  ArrowLeft,
  FileText,
  PenTool,
  Sparkles,
  Coins,
  Sliders,
  Calendar,
  ChevronDown,
  X,
  Plus,
  Pause,
  Ban,
  Copy,
  Trash2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Code,
  Info,
  CheckCircle2,
  Search,
  Check,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { toast } from "sonner";

interface ClientProjectEditViewProps {
  initialJobData?: any;
}

const ALL_SKILL_COLUMNS = [
  ["Figma", "Sketch", "Adobe XD", "Photoshop", "Illustrator"],
  ["UI Design", "UX Design", "Wireframing", "Prototyping", "User Research"],
  ["Design Systems", "Branding", "Typography", "Interaction Design", "Information Architecture"],
  ["Dashboard Design", "Web Design", "Mobile Design", "Front-end Development", "HTML/CSS"]
];

const ALL_ADDITIONAL_SKILL_COLUMNS = [
  ["Prototyping", "Usability Testing", "Motion Design", "Illustration"],
  ["User Research", "Competitive Analysis", "Data Analysis", "Content Strategy"],
  ["Wireframing", "Information Architecture", "Journey Mapping", "A/B Testing"],
  ["Copywriting", "SEO", "Project Management", "Client Communication"]
];

const GENDER_OPTIONS = [
  "Any Gender",
  "Male",
  "Female",
  "Non-binary / Other"
];

const COUNTRY_OPTIONS = [
  "From any country",
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "United Arab Emirates"
];

const DURATION_OPTIONS = [
  "1-2 Weeks",
  "3-4 Weeks",
  "6 Weeks",
  "2-3 Months",
  "3+ Months"
];

const LOCATION_OPTIONS = [
  "Worldwide",
  "India Only",
  "Asia Pacific",
  "North America",
  "Europe"
];

const AVAILABILITY_OPTIONS = [
  "As soon as possible",
  "Within 1-2 weeks",
  "Next month",
  "Flexible"
];

const CATEGORY_OPTIONS = [
  "Design & Creative",
  "Web Development",
  "Mobile Development",
  "Writing & Content",
  "Marketing & Sales"
];

const EXPERIENCE_OPTIONS = [
  "Entry-level",
  "Mid-level",
  "Senior",
  "Expert"
];

export default function ClientProjectEditView({ initialJobData }: ClientProjectEditViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("project");
  const queryClient = useQueryClient();

  // Form State
  const [jobTitle, setJobTitle] = useState(initialJobData?.title || "");
  const [jobCategory, setJobCategory] = useState(initialJobData?.category || "Design & Creative");
  const [tempCategory, setTempCategory] = useState(initialJobData?.category || "Design & Creative");
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fetch logic is handled later in the component.

  const [experienceLevel, setExperienceLevel] = useState(initialJobData?.level || "Intermediate");
  const [tempExperience, setTempExperience] = useState(initialJobData?.level || "Intermediate");
  const [isExperienceOpen, setIsExperienceOpen] = useState(false);
  const [experienceSearchQuery, setExperienceSearchQuery] = useState("");

  const [jobType, setJobType] = useState(initialJobData?.contractType || "Fixed Price");
  const [isJobTypeOpen, setIsJobTypeOpen] = useState(false);
  const [numberHires, setNumberHires] = useState(initialJobData?.hires || 1);

  // Description & Formatting State & Logic
  const editorRef = React.useRef<HTMLDivElement>(null);
  const [jobDescription, setJobDescription] = useState(initialJobData?.description || "");
  const [activeFormats, setActiveFormats] = useState<{ [key: string]: boolean }>({
    bold: false,
    italic: false,
    underline: false,
    bulletList: false,
    orderedList: false,
    code: false,
  });

  const updateActiveFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        bulletList: document.queryCommandState("insertUnorderedList"),
        orderedList: document.queryCommandState("insertOrderedList"),
        code: document.queryCommandValue("formatBlock") === "pre",
      });
    } catch (e) {
      // Ignore
    }
  };

  const handleFormat = (command: string, value: string | null = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    if (command === "code") {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const selectedText = range.toString();
        if (selectedText) {
          const codeNode = document.createElement("code");
          codeNode.className = "bg-slate-100 px-1.5 py-0.5 rounded font-mono text-xs text-brand-primary";
          codeNode.textContent = selectedText;
          range.deleteContents();
          range.insertNode(codeNode);
        } else {
          document.execCommand("formatBlock", false, "pre");
        }
      }
    } else {
      document.execCommand(command, false, value || undefined);
    }

    updateActiveFormats();
    if (editorRef.current) {
      setJobDescription(editorRef.current.innerHTML || "");
    }
  };

  // Required Skills State
  const [requiredSkills, setRequiredSkills] = useState<string[]>(
    initialJobData?.skills || ["Figma", "UI Design", "Design Systems", "Dashboard Design"]
  );
  const [tempRequiredSkills, setTempRequiredSkills] = useState<string[]>(
    initialJobData?.skills || ["Figma", "UI Design", "Design Systems", "Dashboard Design"]
  );
  const [isSkillsOpen, setIsSkillsOpen] = useState(true);
  const [skillSearchQuery, setSkillSearchQuery] = useState("");

  const toggleSkillSelection = (skill: string) => {
    setTempRequiredSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleDoneSkills = () => {
    setRequiredSkills(tempRequiredSkills);
  };

  const handleClearSkills = () => {
    setTempRequiredSkills([]);
  };

  const removeRequiredSkillTag = (skillToRemove: string) => {
    setRequiredSkills((prev) => prev.filter((s) => s !== skillToRemove));
    setTempRequiredSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  // Budget & Duration
  const [budget, setBudget] = useState(initialJobData?.budget || "");
  const [projectDuration, setProjectDuration] = useState(initialJobData?.duration || "");
  const [tempDuration, setTempDuration] = useState(initialJobData?.duration || "");
  const [isDurationOpen, setIsDurationOpen] = useState(false);

  // Start Date Calendar State
  const [startDate, setStartDate] = useState(initialJobData?.startDate || "");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());

  const [isLoadingProject, setIsLoadingProject] = useState(false);

  React.useEffect(() => {
    if (!projectId) return;

    const fetchProjectDetails = async () => {
      setIsLoadingProject(true);
      try {
        const response = await apiClient.get(`/freelance/projects/${projectId}`);
        const project = response.data;
        if (project) {
          setJobTitle(project.title || "");
          setJobCategory(project.category || "Design & Creative");
          setTempCategory(project.category || "Design & Creative");
          setExperienceLevel(project.experienceLevel || "Intermediate");
          setTempExperience(project.experienceLevel || "Intermediate");
          setJobType(project.budgetType === "hourly" ? "Hourly Rate" : (project.budgetType === "milestone" ? "Milestone Based" : "Fixed Price"));
          setNumberHires(project.vacancies || 1);
          setJobDescription(project.description || "");

          if (editorRef.current) {
            editorRef.current.innerHTML = project.description || "";
          }

          const skills = project.skillsRequired || [];
          setRequiredSkills(skills);
          setTempRequiredSkills(skills);

          const maxBud = project.budgetMax || project.budgetMin || 0;
          setBudget(maxBud.toLocaleString());

          let durStr = "6 Weeks";
          if (project.durationDays) {
            if (project.durationDays <= 14) durStr = "1-2 Weeks";
            else if (project.durationDays <= 28) durStr = "3-4 Weeks";
            else if (project.durationDays <= 42) durStr = "6 Weeks";
            else if (project.durationDays <= 60) durStr = "2-3 Months";
            else durStr = "3+ Months";
          }
          setProjectDuration(durStr);
          setTempDuration(durStr);

          if (project.startDate) {
            setStartDate(project.startDate);
            setCalendarDate(new Date(project.startDate));
          }
          if (project.visibility) setVisibility(project.visibility);
          if (project.preferredLocation) setPreferredLocation(project.preferredLocation);
          if (project.availability) setAvailability(project.availability);
          if (project.genderPreference) setSelectedGender(project.genderPreference);
          if (project.countryPreference) setSelectedCountry(project.countryPreference);
        }
      } catch (err) {
        console.error("Failed to fetch project details:", err);
        toast.error("Failed to load project details from backend");
      } finally {
        setIsLoadingProject(false);
      }
    };

    fetchProjectDetails();
  }, [projectId]);

  const daysOfWeek = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const monthsOfYear = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const currentYear = calendarDate.getFullYear();
  const currentMonth = calendarDate.getMonth();

  const handlePrevMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const totalDaysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = getFirstDayOfMonth(currentYear, currentMonth);

  const handleSelectDay = (day: number) => {
    const monthName = monthsOfYear[currentMonth].substring(0, 3);
    const formattedDate = `${monthName} ${day}, ${currentYear}`;
    setStartDate(formattedDate);
    setIsCalendarOpen(false);
  };

  // Preferences
  const [preferredLocation, setPreferredLocation] = useState(initialJobData?.location || "Worldwide");
  const [tempLocation, setTempLocation] = useState(initialJobData?.location || "Worldwide");
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [locationSearchQuery, setLocationSearchQuery] = useState("");

  const [availability, setAvailability] = useState(initialJobData?.availability || "As soon as possible");
  const [tempAvailability, setTempAvailability] = useState(initialJobData?.availability || "As soon as possible");
  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
  const [availabilitySearchQuery, setAvailabilitySearchQuery] = useState("");

  // Gender Selection State (Figma Spec)
  const [selectedGender, setSelectedGender] = useState(initialJobData?.gender || "Any Gender");
  const [tempGender, setTempGender] = useState(initialJobData?.gender || "Any Gender");
  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [genderSearchQuery, setGenderSearchQuery] = useState("");

  // Freelancers Country Location State (Figma Spec)
  const [selectedCountry, setSelectedCountry] = useState(initialJobData?.country || "From any country");
  const [tempCountry, setTempCountry] = useState(initialJobData?.country || "From any country");
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countrySearchQuery, setCountrySearchQuery] = useState("");

  // Sidebar State
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Formatting Toggle
  const toggleFormat = (key: string) => {
    setActiveFormats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Skill Add & Remove
  const removeRequiredSkill = (skillToRemove: string) => {
    setRequiredSkills((prev) => prev.filter((s) => s !== skillToRemove));
    if (errors.skillsRequired) setErrors((prev) => ({ ...prev, skillsRequired: "" }));
  };

  // Save Handler
  const handleSaveChanges = async () => {
    if (!projectId) return;

    const budgetClean = parseInt(budget.replace(/[^0-9]/g, ""), 10) || 0;
    const mergedSkills = [...requiredSkills];

    // Frontend Validation
    const newErrors: Record<string, string> = {};
    if (!jobTitle.trim()) newErrors.title = "Project title is required.";
    if (!jobCategory || jobCategory === "Select Category") newErrors.category = "Please select a category.";
    if (!experienceLevel || experienceLevel === "Select Level") newErrors.experienceLevel = "Please select an experience level.";
    if (budgetClean < 500) newErrors.budget = "Minimum budget must be at least ₹500.";
    if (!projectDuration || projectDuration === "Select Duration") newErrors.duration = "Please specify the project duration.";

    const textDesc = jobDescription.replace(/<[^>]*>?/gm, '').trim();
    if (!textDesc) newErrors.description = "Please add a description for your project.";

    if (requiredSkills.length === 0) newErrors.skillsRequired = "Please select at least one required skill.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      let durationDays = 42;
      if (projectDuration === "1-2 Weeks") durationDays = 14;
      else if (projectDuration === "3-4 Weeks") durationDays = 28;
      else if (projectDuration === "6 Weeks") durationDays = 42;
      else if (projectDuration === "2-3 Months") durationDays = 60;
      else if (projectDuration === "3+ Months") durationDays = 90;

      const payload = {
        title: jobTitle,
        category: jobCategory,
        experienceLevel: experienceLevel,
        budgetType: jobType === "Hourly Rate" ? "hourly" : (jobType === "Milestone Based" ? "milestone" : "fixed"),
        budgetMin: Math.round(budgetClean * 0.8),
        budgetMax: budgetClean,
        durationDays: durationDays,
        description: jobDescription,
        skillsRequired: mergedSkills,
        vacancies: numberHires,
        startDate: startDate,
        visibility: visibility,
        preferredLocation: preferredLocation,
        availability: availability,
        genderPreference: selectedGender,
        countryPreference: selectedCountry,
      };

      await apiClient.patch(`/freelance/projects/${projectId}`, payload);
      await queryClient.invalidateQueries({ queryKey: ['freelance-project', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['freelance-projects'] });
      toast.success("Project updated successfully!");
      router.push(projectId ? `/client/projects/${projectId}` : "/client/projects");
    } catch (err: any) {
      console.error("Failed to update project:", err);
      let errorMessage = "Failed to save project changes";

      const newBackendErrors: Record<string, string> = {};

      if (err.response?.data) {
        const data = err.response.data;
        if (Array.isArray(data.message)) {
          errorMessage = data.message.join(", ");
          data.message.forEach((msg: string) => {
            const lowerMsg = msg.toLowerCase();
            if (lowerMsg.includes("title")) newBackendErrors.title = msg;
            else if (lowerMsg.includes("category")) newBackendErrors.category = msg;
            else if (lowerMsg.includes("experience") || lowerMsg.includes("level")) newBackendErrors.experienceLevel = msg;
            else if (lowerMsg.includes("budget")) newBackendErrors.budget = msg;
            else if (lowerMsg.includes("duration")) newBackendErrors.duration = msg;
            else if (lowerMsg.includes("description")) newBackendErrors.description = msg;
            else if (lowerMsg.includes("skill")) newBackendErrors.skillsRequired = msg;
          });
        } else if (typeof data.message === "string") {
          errorMessage = data.message;
          if (errorMessage.toLowerCase().includes("budget")) newBackendErrors.budget = errorMessage;
        } else if (typeof data.error === "string") {
          errorMessage = data.error;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      if (Object.keys(newBackendErrors).length > 0) {
        setErrors(newBackendErrors);
      }

      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: "open" | "closed") => {
    if (!projectId) return;
    try {
      await apiClient.patch(`/freelance/projects/${projectId}`, { status: newStatus });
      toast.success(`Project marked as ${newStatus === 'open' ? 'Open' : 'Closed'} successfully!`);
      router.push(projectId ? `/client/projects/${projectId}` : "/client/projects");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update project status");
    }
  };

  const handleDeleteProject = async () => {
    if (!projectId) return;
    try {
      await apiClient.delete(`/freelance/projects/${projectId}`);
      toast.success("Project deleted successfully");
      router.push("/client/projects");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete project");
    }
  };

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const dropdown = target.closest('[data-dropdown-id]');
      const clickedId = dropdown ? dropdown.getAttribute('data-dropdown-id') : null;

      if (clickedId !== 'category') setIsCategoryOpen(false);
      if (clickedId !== 'experience') setIsExperienceOpen(false);
      if (clickedId !== 'jobType') setIsJobTypeOpen(false);
      if (clickedId !== 'skills') setIsSkillsOpen(false);
      if (clickedId !== 'duration') setIsDurationOpen(false);
      if (clickedId !== 'calendar') setIsCalendarOpen(false);
      if (clickedId !== 'location') setIsLocationOpen(false);
      if (clickedId !== 'availability') setIsAvailabilityOpen(false);
      if (clickedId !== 'gender') setIsGenderOpen(false);
      if (clickedId !== 'country') setIsCountryOpen(false);
    };

    document.addEventListener('mousedown', handleGlobalClick);
    return () => document.removeEventListener('mousedown', handleGlobalClick);
  }, []);

  return (
    <div className="w-full max-w-[1400px] mx-auto font-sans space-y-6 text-slate-800 animate-fadeIn pb-16">

      {/* 1. TOP HEADER & BREADCRUMB ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Breadcrumbs & Title */}
        <div className="space-y-1">
          {/* Clean Minimal Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium pb-0.5">
            <button
              onClick={() => router.push("/client/projects")}
              className="hover:text-brand-primary transition-colors cursor-pointer"
            >
              Projects
            </button>
            <span>/</span>
            {projectId && (
              <>
                <button
                  onClick={() => router.push(`/client/projects/${projectId}`)}
                  className="hover:text-brand-primary transition-colors cursor-pointer"
                >
                  Overview
                </button>
                <span>/</span>
              </>
            )}
            <span className="text-slate-900 font-semibold">Edit Project</span>
          </div>

          {/* Title & Subtitle */}
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Edit Project</h1>
          <p className="text-sm text-slate-500 font-medium">
            Update your project details and save changes.
          </p>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(projectId ? `/client/projects/${projectId}` : "/client/projects")}
            className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl transition-all shadow-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={isSaving}
            className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-brand-primary/10 active:scale-95 cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN TWO COLUMN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* LEFT COLUMN (~68% width -> lg:col-span-8) */}
        <div className="lg:col-span-8 flex flex-col gap-6">

          {/* Card 1: Basic Information */}
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-6">

            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-brand-primary" />
              </div>
              <h2 className="font-bold text-base text-slate-900">Basic Information</h2>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">

              {/* Project Title */}
              <div className="flex flex-col items-start w-full relative">
                <div className="w-full flex justify-between items-center pb-1 h-8">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Project Title <span className="text-red-500 ml-1">*</span>
                  </label>
                  <span className="text-xs text-slate-400 font-medium font-['Plus_Jakarta_Sans']">
                    {jobTitle.length}/120
                  </span>
                </div>
                <div className={`w-full h-[50px] bg-white border ${errors.title ? 'border-red-500 focus-within:border-red-500' : 'border-[#CBD5E1] hover:border-slate-400 focus-within:border-brand-primary'} rounded-[8px] p-3 flex flex-row items-center transition-colors shadow-xs`}>
                  <input
                    type="text"
                    maxLength={120}
                    value={jobTitle}
                    onChange={(e) => {
                      setJobTitle(e.target.value);
                      if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                    }}
                    className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B] focus:outline-none"
                    placeholder="e.g. Senior UI/UX Designer - Dashboard Redesign"
                  />
                </div>
                {errors.title && <span className="text-[12px] font-medium text-red-500 mt-1">{errors.title}</span>}
              </div>

              {/* Category & Experience Level */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Category Dropdown Module */}
                <div data-dropdown-id="category" className="flex flex-col items-start w-full relative">
                  <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                    <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center ">
                      Project Category <span className="text-red-500 ml-1">*</span>
                    </label>
                  </div>

                  <div
                    onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                    className={`w-full h-[50px] bg-white border ${errors.category ? 'border-red-500' : isCategoryOpen ? 'border-brand-primary' : 'border-[#CBD5E1] hover:border-slate-400'} rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                  >
                    <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                      {jobCategory}
                    </span>
                    <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isCategoryOpen ? "rotate-180 text-brand-primary" : ""}`} />
                  </div>

                  {isCategoryOpen && (
                    <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">
                      <div className="p-3 w-full border-b border-slate-100">
                        <div className="relative w-full h-[39px]">
                          <input
                            type="text"
                            value={categorySearchQuery}
                            onChange={(e) => setCategorySearchQuery(e.target.value)}
                            placeholder="Search category..."
                            className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                          />
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                            <Search className="w-4 h-4" />
                          </div>
                        </div>
                      </div>

                      <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                        {CATEGORY_OPTIONS
                          .map((cat) => {
                            const isSelected = jobCategory === cat;
                            return (
                              <div
                                key={cat}
                                onClick={() => {
                                  setJobCategory(cat);
                                  setTempCategory(cat);
                                  setIsCategoryOpen(false);
                                  if (errors.category) setErrors((prev) => ({ ...prev, category: "" }));
                                }}
                                className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                  }`}
                              >
                                <div
                                  className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                    ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                    : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                    }`}
                                >
                                  {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                                </div>
                                <span
                                  className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                    }`}
                                >
                                  {cat}
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                  {errors.category && <span className="text-[12px] font-medium text-red-500 mt-1">{errors.category}</span>}
                </div>

                {/* Experience Level Dropdown Module */}
                <div data-dropdown-id="experience" className="flex flex-col items-start w-full relative">
                  <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                    <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                      Experience Level <span className="text-red-500 ml-1">*</span>
                    </label>
                  </div>

                  <div
                    onClick={() => setIsExperienceOpen(!isExperienceOpen)}
                    className={`w-full h-[50px] bg-white border ${errors.experienceLevel ? 'border-red-500' : isExperienceOpen ? 'border-brand-primary' : 'border-[#CBD5E1] hover:border-slate-400'} rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                  >
                    <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                      {experienceLevel}
                    </span>
                    <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isExperienceOpen ? "rotate-180 text-brand-primary" : ""}`} />
                  </div>

                  {isExperienceOpen && (
                    <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">
                      <div className="p-3 w-full border-b border-slate-100">
                        <div className="relative w-full h-[39px]">
                          <input
                            type="text"
                            value={experienceSearchQuery}
                            onChange={(e) => setExperienceSearchQuery(e.target.value)}
                            placeholder="Search level..."
                            className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                          />
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                            <Search className="w-4 h-4" />
                          </div>
                        </div>
                      </div>

                      <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                        {EXPERIENCE_OPTIONS
                          .filter((exp) => exp.toLowerCase().includes(experienceSearchQuery.toLowerCase()))
                          .map((level) => {
                            const isSelected = experienceLevel === level;
                            return (
                              <div
                                key={level}
                                onClick={() => {
                                  setExperienceLevel(level);
                                  setTempExperience(level);
                                  setIsExperienceOpen(false);
                                  if (errors.experienceLevel) setErrors((prev) => ({ ...prev, experienceLevel: "" }));
                                }}
                                className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                  }`}
                              >
                                <div
                                  className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                    ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                    : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                    }`}
                                >
                                  {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                                </div>
                                <span
                                  className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                    }`}
                                >
                                  {level}
                                </span>
                              </div>
                            );
                          })}
                      </div>
                      <div className="h-6"></div>
                    </div>
                  )}
                  {errors.experienceLevel && <span className="text-[12px] font-medium text-red-500 mt-1">{errors.experienceLevel}</span>}
                </div>

              </div>

              {/* Project Type & Number of Hires */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Project Type (Custom Toggle with Icons matching Mockup Image) */}
                <div data-dropdown-id="jobType" className="flex flex-col items-start w-full relative">
                  <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                    <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                      Project Type <span className="text-red-500 ml-1">*</span>
                    </label>
                  </div>

                  {/* Trigger Display Box */}
                  <div
                    onClick={() => setIsJobTypeOpen(!isJobTypeOpen)}
                    className={`w-full h-[50px] bg-white border ${isJobTypeOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                      } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                  >
                    <div className="flex items-center gap-2.5">
                      {jobType === "Fixed Price" && <Check className="w-4 h-4 text-brand-primary" />}
                      {jobType === "Hourly Rate" && <Clock className="w-4 h-4 text-[#334155]" />}
                      {jobType === "Milestone Based" && <Flag className="w-4 h-4 text-[#334155]" />}
                      <span className="font-['Plus_Jakarta_Sans'] font-medium text-base leading-6 text-[#1E293B]">
                        {jobType}
                      </span>
                    </div>
                    <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isJobTypeOpen ? "rotate-180 text-brand-primary" : ""}`} />
                  </div>

                  {/* Open Dropdown Popover (Exact Image Design) */}
                  {isJobTypeOpen && (
                    <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-2xl p-2 flex flex-col gap-1 z-30 animate-fadeIn min-w-[240px]">

                      {/* Option 1: Fixed Price */}
                      <div
                        onClick={() => {
                          setJobType("Fixed Price");
                          setIsJobTypeOpen(false);
                        }}
                        className={`w-full p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${jobType === "Fixed Price"
                          ? "bg-brand-primary/10 text-brand-primary font-semibold"
                          : "hover:bg-slate-50 text-[#1E293B] font-medium"
                          }`}
                      >
                        <Check className={`w-4.5 h-4.5 ${jobType === "Fixed Price" ? "text-brand-primary" : "text-[#334155]"}`} />
                        <span className="font-['Plus_Jakarta_Sans'] text-base">Fixed Price</span>
                      </div>

                      {/* Option 2: Hourly Rate */}
                      <div
                        onClick={() => {
                          setJobType("Hourly Rate");
                          setIsJobTypeOpen(false);
                        }}
                        className={`w-full p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${jobType === "Hourly Rate"
                          ? "bg-brand-primary/10 text-brand-primary font-semibold"
                          : "hover:bg-slate-50 text-[#1E293B] font-medium"
                          }`}
                      >
                        {jobType === "Hourly Rate" ? (
                          <Check className="w-4.5 h-4.5 text-brand-primary" />
                        ) : (
                          <Clock className="w-4.5 h-4.5 text-[#334155]" />
                        )}
                        <span className="font-['Plus_Jakarta_Sans'] text-base">Hourly Rate</span>
                      </div>

                      {/* Option 3: Milestone Based */}
                      <div
                        onClick={() => {
                          setJobType("Milestone Based");
                          setIsJobTypeOpen(false);
                        }}
                        className={`w-full p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${jobType === "Milestone Based"
                          ? "bg-brand-primary/10 text-brand-primary font-semibold"
                          : "hover:bg-slate-50 text-[#1E293B] font-medium"
                          }`}
                      >
                        {jobType === "Milestone Based" ? (
                          <Check className="w-4.5 h-4.5 text-brand-primary" />
                        ) : (
                          <Flag className="w-4.5 h-4.5 text-[#334155]" />
                        )}
                        <span className="font-['Plus_Jakarta_Sans'] text-base">Milestone Based</span>
                      </div>

                    </div>
                  )}
                </div>

                {/* Number of Hires */}
                <div className="flex flex-col items-start w-full relative">
                  <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                    <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                      Number of Hires
                    </label>
                  </div>
                  <div className="w-full h-[50px] bg-slate-50 border border-[#CBD5E1] rounded-[8px] p-3 flex flex-row items-center shadow-xs opacity-70">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={numberHires}
                      onChange={(e) => setNumberHires(parseInt(e.target.value) || 1)}
                      className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B] focus:outline-none cursor-not-allowed"
                      readOnly
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 font-medium">Projects currently allow only one hire.</p>
                </div>

              </div>

            </div>

          </div>

          {/* Card 2: Job Description */}
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-6">

            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
                <PenTool className="w-4 h-4 text-brand-primary" />
              </div>
              <h2 className="font-bold text-base text-slate-900">Job Description</h2>
            </div>

            {/* Text Editor Group */}
            <div className="flex flex-col gap-1.5 w-full">
              {/* Text Editor Container */}
              <div className={`border ${errors.description ? 'border-red-500 focus-within:border-red-500' : 'border-slate-200 focus-within:border-brand-primary focus-within:ring-brand-primary/10'} rounded-xl overflow-hidden focus-within:ring-2 transition-all`}>

                {/* Toolbar */}
                <div className="flex items-center gap-1 p-2 bg-slate-50/80 border-b border-slate-200 flex-wrap">
                  {/* Bold */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("bold");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.bold ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Bold"
                  >
                    <Bold className="w-4 h-4" />
                  </button>

                  {/* Italic */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("italic");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.italic ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Italic"
                  >
                    <Italic className="w-4 h-4" />
                  </button>

                  {/* Underline */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("underline");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.underline ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Underline"
                  >
                    <Underline className="w-4 h-4" />
                  </button>

                  <div className="w-[1px] h-4 bg-slate-300 mx-1" />

                  {/* Bullet List */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("insertUnorderedList");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.bulletList ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Bullet List"
                  >
                    <List className="w-4 h-4" />
                  </button>

                  {/* Numbered List */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("insertOrderedList");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.orderedList ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Numbered List"
                  >
                    <ListOrdered className="w-4 h-4" />
                  </button>

                  <div className="w-[1px] h-4 bg-slate-300 mx-1" />

                  {/* Code Block */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleFormat("code");
                    }}
                    className={`p-1.5 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer ${activeFormats.code ? "bg-slate-200 text-brand-primary font-bold" : "text-slate-600"
                      }`}
                    title="Code block"
                  >
                    <Code className="w-4 h-4" />
                  </button>
                </div>

                {/* Content Editable Rich Text Area */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => {
                    setJobDescription(e.currentTarget.innerHTML || "");
                    if (errors.description) setErrors((prev) => ({ ...prev, description: "" }));
                  }}
                  onKeyUp={updateActiveFormats}
                  onMouseUp={updateActiveFormats}
                  className="w-full min-h-[140px] p-4 bg-white text-slate-800 text-sm font-normal leading-relaxed focus:outline-none overflow-y-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5 [&_li]:my-0.5 [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-xs [&_code]:text-brand-primary [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:my-2"
                >
                  We're looking for a Senior UI/UX Designer to redesign the main analytics dashboard for our LMS platform. The goal is to improve usability, visual hierarchy, and data clarity. You will collaborate with product managers and developers to deliver a clean, intuitive and responsive dashboard experience.
                </div>

                {/* Bottom Character Counter */}
                <div className="p-2 px-4 bg-white border-t border-slate-100 flex justify-end text-[11px] text-slate-400 font-medium font-['Plus_Jakarta_Sans']">
                  {jobDescription.replace(/<[^>]*>/g, "").length}/3000
                </div>

              </div>
              {errors.description && <span className="text-[12px] font-medium text-red-500 px-1">{errors.description}</span>}
            </div>

          </div>

          {/* Card 3: Skills & Expertise */}
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-6">

            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-brand-primary" />
              </div>
              <h2 className="font-bold text-base text-slate-900">Skills & Expertise</h2>
            </div>

            {/* Skills Inputs */}
            <div className="space-y-4">

              {/* REQUIRED SKILLS SECTION (Exact Figma CSS Spec Implementation) */}
              <div className="flex flex-col items-start gap-4 w-full">

                {/* Heading 2 */}
                <div className="w-full flex items-center h-4">
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-xs leading-4 tracking-[0.6px] uppercase text-[#6B7280]">
                    REQUIRED SKILLS <span className="text-red-500">*</span>
                  </span>
                </div>

                {/* Skills Container Group */}
                <div data-dropdown-id="skills" className="flex flex-col gap-1 w-full">
                  {/* Background + Border + Shadow Container */}
                  <div className={`w-full bg-white border ${errors.skillsRequired ? 'border-red-500' : 'border-[#E5E7EB]'} shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] flex flex-col overflow-hidden`}>

                    {/* SelectedTagsHeader */}
                    <div className="w-full border-b border-[#F3F4F6] p-4 flex flex-row justify-between items-center min-h-[67px] gap-4">

                      {/* Selected Tags Container */}
                      <div className="flex flex-row items-center gap-2 flex-wrap min-h-[34px] flex-1 min-w-0">
                        {requiredSkills.map((skill) => (
                          <div
                            key={skill}
                            className="h-auto min-h-[34px] max-w-full px-3 py-1.5 bg-brand-primary/10 border border-brand-primary/25 rounded-[8px] flex flex-row items-center gap-2"
                          >
                            <span className="font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 text-brand-primary truncate" title={skill}>
                              {skill}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeRequiredSkillTag(skill)}
                              className="w-[9px] h-5 font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 text-brand-primary hover:text-brand-primary-hover flex items-center justify-center cursor-pointer shrink-0"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Toggle Dropdown Chevron Button */}
                      <button
                        type="button"
                        onClick={() => setIsSkillsOpen(!isSkillsOpen)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer shrink-0"
                        title={isSkillsOpen ? "Collapse Skills Selector" : "Expand Skills Selector"}
                      >
                        <div className="w-5 h-5 border border-[#9CA3AF] rounded flex items-center justify-center text-[#9CA3AF] hover:border-slate-600 hover:text-slate-600 transition-colors">
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isSkillsOpen ? "rotate-180" : ""}`} />
                        </div>
                      </button>

                    </div>

                    {/* SkillSelectorDropdown Body */}
                    {isSkillsOpen && (
                      <div className="w-full p-5 flex flex-col items-start gap-6 bg-white">

                        {/* Search Input */}
                        <div className="relative w-full h-[42px]">
                          <input
                            type="text"
                            value={skillSearchQuery}
                            onChange={(e) => setSkillSearchQuery(e.target.value)}
                            placeholder="Search skills..."
                            className="w-full h-[42px] pl-10 pr-3 bg-white border border-[#E5E7EB] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#9CA3AF] focus:outline-none focus:border-brand-primary transition-colors"
                          />
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#9CA3AF]">
                            <Search className="w-4 h-4" />
                          </div>
                        </div>

                        {/* Checkbox Grid (4 Columns) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 w-full min-h-[148px]">
                          {ALL_SKILL_COLUMNS.map((colSkills, colIdx) => (
                            <div key={colIdx} className="flex flex-col items-start gap-3 w-full">
                              {colSkills
                                .filter((s) => s.toLowerCase().includes(skillSearchQuery.toLowerCase()))
                                .map((skill) => {
                                  const isChecked = tempRequiredSkills.includes(skill);
                                  return (
                                    <div
                                      key={skill}
                                      onClick={() => toggleSkillSelection(skill)}
                                      className="flex flex-row items-center gap-[10px] h-5 w-full cursor-pointer group"
                                    >
                                      <div
                                        className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center transition-all ${isChecked
                                          ? "bg-brand-primary border border-brand-primary"
                                          : "bg-white border border-[#D1D5DB] group-hover:border-brand-primary/50"
                                          }`}
                                      >
                                        {isChecked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                                      </div>
                                      <span className="font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 text-[#475569]">
                                        {skill}
                                      </span>
                                    </div>
                                  );
                                })}
                            </div>
                          ))}
                        </div>

                      </div>
                    )}

                    {/* DropdownFooter */}
                    {isSkillsOpen && (
                      <div className="w-full px-5 py-4 bg-[#F9FAFB] border-t border-[#F3F4F6] flex flex-row justify-between items-center min-h-[65px]">
                        {/* Left: {count} selected */}
                        <span className="font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 text-brand-primary">
                          {tempRequiredSkills.length} selected
                        </span>

                        {/* Right: Clear & Done */}
                        <div className="flex flex-row items-center gap-5">
                          <button
                            type="button"
                            onClick={handleClearSkills}
                            className="font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 text-[#6B7280] hover:text-slate-800 transition-colors cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            onClick={handleDoneSkills}
                            className="px-5 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-['Plus_Jakarta_Sans'] font-normal text-sm leading-5 rounded-[8px] transition-all cursor-pointer shadow-sm"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    )}

                  </div>
                  {errors.skillsRequired && <span className="text-[12px] font-medium text-red-500 px-1">{errors.skillsRequired}</span>}
                </div>

              </div>

            </div>

          </div>

          {/* Card 4: Budget & Duration */}
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-6">

            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4 text-brand-primary" />
              </div>
              <h2 className="font-bold text-base text-slate-900">Budget & Duration</h2>
            </div>

            {/* Grid Row (3 Cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {/* Budget */}
              <div className="flex flex-col items-start w-full relative">
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Budget <span className="text-red-500 ml-1">*</span>
                  </label>
                </div>

                <div className={`w-full h-[50px] bg-white border ${errors.budget ? 'border-red-500 focus-within:border-red-500' : 'border-[#CBD5E1] hover:border-slate-400 focus-within:border-brand-primary'} rounded-[8px] p-3 flex flex-row justify-between items-center transition-colors shadow-xs`}>
                  <div className="flex items-center gap-1.5 flex-1">
                    <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">₹</span>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => {
                        setBudget(e.target.value);
                        if (errors.budget) setErrors((prev) => ({ ...prev, budget: "" }));
                      }}
                      className="w-full bg-transparent font-['Plus_Jakarta_Sans'] font-medium text-base leading-6 text-[#1E293B] focus:outline-none"
                    />
                  </div>
                  <div className="shrink-0">
                    <span className="px-2.5 py-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-[6px] font-['Plus_Jakarta_Sans'] font-medium text-xs text-[#475569]">
                      Fixed Price
                    </span>
                  </div>
                </div>
                {errors.budget && <span className="text-[12px] font-medium text-red-500 mt-1">{errors.budget}</span>}
              </div>

              {/* Project Duration Dropdown Module (No Search Box, Chevron Icon) */}
              <div data-dropdown-id="duration" className="flex flex-col items-start w-full relative">
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Project Duration <span className="text-red-500 ml-1">*</span>
                  </label>
                </div>

                <div
                  onClick={() => setIsDurationOpen(!isDurationOpen)}
                  className={`w-full h-[50px] bg-white border ${errors.duration ? 'border-red-500' : isDurationOpen ? 'border-brand-primary' : 'border-[#CBD5E1] hover:border-slate-400'} rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                    {projectDuration}
                  </span>
                  <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isDurationOpen ? "rotate-180 text-brand-primary" : ""}`} />
                </div>

                {isDurationOpen && (
                  <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">
                    <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                      {DURATION_OPTIONS.map((dur) => {
                        const isSelected = projectDuration === dur;
                        return (
                          <div
                            key={dur}
                            onClick={() => {
                              setProjectDuration(dur);
                              setTempDuration(dur);
                              setIsDurationOpen(false);
                              if (errors.duration) setErrors((prev) => ({ ...prev, duration: "" }));
                            }}
                            className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                              }`}
                          >
                            <div
                              className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                }`}
                            >
                              {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                            </div>
                            <span
                              className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                }`}
                            >
                              {dur}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="h-6"></div>
                  </div>
                )}
                {errors.duration && <span className="text-[12px] font-medium text-red-500 mt-1">{errors.duration}</span>}
              </div>

              {/* Start Date (With Interactive Date Picker Calendar Popover) */}
              <div data-dropdown-id="calendar" className="flex flex-col items-start w-full relative">
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Start Date (Optional)
                  </label>
                </div>

                <div
                  onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                  className={`w-full h-[50px] bg-white border ${isCalendarOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                    } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span
                    className={`font-['Plus_Jakarta_Sans'] text-base leading-6 ${startDate ? "text-[#1E293B] font-medium" : "text-[#94A3B8] font-normal"
                      }`}
                  >
                    {startDate || "Select start date"}
                  </span>
                  <Calendar className="w-[20px] h-[20px] text-[#94A3B8] shrink-0" />
                </div>

                {isCalendarOpen && (
                  <div className="absolute top-[88px] right-0 w-[290px] bg-white border border-[#E2E8F0] shadow-[0px_10px_20px_rgba(0,0,0,0.12)] rounded-[12px] p-4 flex flex-col gap-3 z-30 animate-fadeIn">

                    {/* Calendar Header: Month, Year & Navigation */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="font-['Plus_Jakarta_Sans'] font-semibold text-sm text-[#1E293B]">
                        {monthsOfYear[currentMonth]} {currentYear}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handlePrevMonth}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                          title="Previous Month"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextMonth}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                          title="Next Month"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Weekdays Header Row */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {daysOfWeek.map((day) => (
                        <span key={day} className="font-['Plus_Jakarta_Sans'] font-medium text-xs text-slate-400">
                          {day}
                        </span>
                      ))}
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {/* Empty slots before first day of month */}
                      {Array.from({ length: firstDayIndex }).map((_, i) => (
                        <div key={`empty-${i}`} className="w-8 h-8" />
                      ))}

                      {/* Actual days of month */}
                      {Array.from({ length: totalDaysInMonth }).map((_, i) => {
                        const dayNum = i + 1;
                        const formattedCheck = `${monthsOfYear[currentMonth].substring(0, 3)} ${dayNum}, ${currentYear}`;
                        const isSelected = startDate === formattedCheck;

                        return (
                          <button
                            key={dayNum}
                            type="button"
                            onClick={() => handleSelectDay(dayNum)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-['Plus_Jakarta_Sans'] text-xs transition-all cursor-pointer ${isSelected
                              ? "bg-brand-primary text-white font-bold shadow-sm"
                              : "hover:bg-brand-primary/10 hover:text-brand-primary text-slate-700 font-medium"
                              }`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>

                    {/* Calendar Footer Actions */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setStartDate("");
                          setIsCalendarOpen(false);
                        }}
                        className="font-['Plus_Jakarta_Sans'] font-medium text-xs text-[#64748B] hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const today = new Date();
                          setCalendarDate(today);
                          handleSelectDay(today.getDate());
                        }}
                        className="font-['Plus_Jakarta_Sans'] font-semibold text-xs text-brand-primary hover:text-brand-primary-hover transition-colors cursor-pointer"
                      >
                        Today
                      </button>
                    </div>

                  </div>
                )}
              </div>

            </div>

          </div>

          {/* Card 5: Preferences */}
          <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-6">

            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
                <Sliders className="w-4 h-4 text-brand-primary" />
              </div>
              <h2 className="font-bold text-base text-slate-900">Preferences</h2>
            </div>

            {/* Grid Row (2 Cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Preferred Location Dropdown Module */}
              <div data-dropdown-id="location" className="flex flex-col items-start w-full relative">
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Preferred Location
                  </label>
                </div>

                <div
                  onClick={() => setIsLocationOpen(!isLocationOpen)}
                  className={`w-full h-[50px] bg-white border ${isLocationOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                    } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                    {preferredLocation}
                  </span>
                  <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isLocationOpen ? "rotate-180 text-brand-primary" : ""}`} />
                </div>

                {isLocationOpen && (
                  <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">
                    <div className="p-3 w-full border-b border-slate-100">
                      <div className="relative w-full h-[39px]">
                        <input
                          type="text"
                          value={locationSearchQuery}
                          onChange={(e) => setLocationSearchQuery(e.target.value)}
                          placeholder="Search location..."
                          className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                          <Search className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                      {LOCATION_OPTIONS
                        .filter((loc) => loc.toLowerCase().includes(locationSearchQuery.toLowerCase()))
                        .map((loc) => {
                          const isSelected = preferredLocation === loc;
                          return (
                            <div
                              key={loc}
                              onClick={() => {
                                setPreferredLocation(loc);
                                setTempLocation(loc);
                                setIsLocationOpen(false);
                              }}
                              className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                }`}
                            >
                              <div
                                className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                  ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                  : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                  }`}
                              >
                                {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                              </div>
                              <span
                                className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                  }`}
                              >
                                {loc}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                    <div className="h-6"></div>
                  </div>
                )}
              </div>

              {/* Availability Dropdown Module */}
              <div data-dropdown-id="availability" className="flex flex-col items-start w-full relative">
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Availability
                  </label>
                </div>

                <div
                  onClick={() => setIsAvailabilityOpen(!isAvailabilityOpen)}
                  className={`w-full h-[50px] bg-white border ${isAvailabilityOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                    } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                    {availability}
                  </span>
                  <ChevronDown className={`w-[16px] h-[16px] transition-transform text-[#94A3B8] ${isAvailabilityOpen ? "rotate-180 text-brand-primary" : ""}`} />
                </div>

                {isAvailabilityOpen && (
                  <div className="absolute top-[88px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">
                    <div className="p-3 w-full border-b border-slate-100">
                      <div className="relative w-full h-[39px]">
                        <input
                          type="text"
                          value={availabilitySearchQuery}
                          onChange={(e) => setAvailabilitySearchQuery(e.target.value)}
                          placeholder="Search availability..."
                          className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                          <Search className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                      {AVAILABILITY_OPTIONS
                        .filter((av) => av.toLowerCase().includes(availabilitySearchQuery.toLowerCase()))
                        .map((av) => {
                          const isSelected = availability === av;
                          return (
                            <div
                              key={av}
                              onClick={() => {
                                setAvailability(av);
                                setTempAvailability(av);
                                setIsAvailabilityOpen(false);
                              }}
                              className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                }`}
                            >
                              <div
                                className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                  ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                  : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                  }`}
                              >
                                {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                              </div>
                              <span
                                className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                  }`}
                              >
                                {av}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                    <div className="h-6"></div>
                  </div>
                )}
              </div>

              {/* Gender Selection Column (Exact Figma CSS Spec) */}
              <div data-dropdown-id="gender" className="flex flex-col items-start w-full relative sm:col-span-2 md:col-span-1">

                {/* Label:margin */}
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Gender I want to hire <span className="text-red-500 ml-1">*</span>
                  </label>
                </div>

                {/* Dropdown Trigger Display */}
                <div
                  onClick={() => setIsGenderOpen(!isGenderOpen)}
                  className={`w-full h-[50px] bg-white border ${isGenderOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                    } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                    {selectedGender}
                  </span>
                  <div className="w-5 h-5 flex items-center justify-center shrink-0 text-[#94A3B8]">
                    <ChevronDown className={`w-[16px] h-[16px] transition-transform ${isGenderOpen ? "rotate-180 text-brand-primary" : ""}`} />
                  </div>
                </div>

                {/* Open Menu Box */}
                {isGenderOpen && (
                  <div className="absolute bottom-[60px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_-10px_15px_-3px_rgba(0,0,0,0.1),0px_-4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">

                    {/* Search Box */}
                    <div className="p-3 w-full border-b border-slate-100">
                      <div className="relative w-full h-[39px]">
                        <input
                          type="text"
                          value={genderSearchQuery}
                          onChange={(e) => setGenderSearchQuery(e.target.value)}
                          placeholder="Search gender..."
                          className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                          <Search className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    {/* Options List */}
                    <div className="p-2 flex flex-col w-full gap-1 max-h-[184px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                      {GENDER_OPTIONS
                        .filter((g) => g.toLowerCase().includes(genderSearchQuery.toLowerCase()))
                        .map((gender) => {
                          const isSelected = selectedGender === gender;
                          return (
                            <div
                              key={gender}
                              onClick={() => {
                                setSelectedGender(gender);
                                setTempGender(gender);
                                setIsGenderOpen(false);
                              }}
                              className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                }`}
                            >
                              {/* Radio Input */}
                              <div
                                className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                  ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                  : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                  }`}
                              >
                                {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                              </div>

                              {/* Label */}
                              <span
                                className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                  }`}
                              >
                                {gender}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                    <div className="h-6"></div>
                  </div>
                )}

              </div>

              {/* Freelancers Selection Column (Exact Figma CSS Spec) */}
              <div data-dropdown-id="country" className="flex flex-col items-start w-full relative sm:col-span-2 md:col-span-1">

                {/* Label:margin */}
                <div className="w-full flex flex-col items-start pb-1 h-8 justify-center">
                  <label className="font-['Plus_Jakarta_Sans'] font-medium text-sm leading-5 text-[#334155] flex items-center">
                    Freelancers I want to hire <span className="text-red-500 ml-1">*</span>
                  </label>
                </div>

                {/* Dropdown Trigger Display */}
                <div
                  onClick={() => setIsCountryOpen(!isCountryOpen)}
                  className={`w-full h-[50px] bg-white border ${isCountryOpen ? "border-brand-primary" : "border-[#CBD5E1] hover:border-slate-400"
                    } rounded-[8px] p-3 flex flex-row justify-between items-center cursor-pointer transition-colors shadow-xs`}
                >
                  <span className="font-['Plus_Jakarta_Sans'] font-normal text-base leading-6 text-[#1E293B]">
                    {selectedCountry}
                  </span>
                  <div className="w-5 h-5 flex items-center justify-center shrink-0 text-[#94A3B8]">
                    <ChevronDown className={`w-[16px] h-[16px] transition-transform ${isCountryOpen ? "rotate-180 text-brand-primary" : ""}`} />
                  </div>
                </div>

                {/* Open Menu Box */}
                {isCountryOpen && (
                  <div className="absolute bottom-[60px] left-0 w-full bg-white border border-[#E2E8F0] shadow-[0px_-10px_15px_-3px_rgba(0,0,0,0.1),0px_-4px_6px_-4px_rgba(0,0,0,0.1)] rounded-[8px] flex flex-col overflow-hidden z-30 animate-fadeIn">

                    {/* Search Box */}
                    <div className="p-3 w-full border-b border-slate-100">
                      <div className="relative w-full h-[39px]">
                        <input
                          type="text"
                          value={countrySearchQuery}
                          onChange={(e) => setCountrySearchQuery(e.target.value)}
                          placeholder="Search country..."
                          className="w-full h-[39px] pl-9 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] font-['Plus_Jakarta_Sans'] font-normal text-sm text-slate-800 placeholder-[#94A3B8] focus:outline-none focus:border-brand-primary transition-colors"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#94A3B8]">
                          <Search className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    {/* Options List Scrollable Area */}
                    <div className="p-2 flex flex-col w-full gap-1 max-h-[300px] overflow-y-auto custom-scrollbar" data-lenis-prevent="true">
                      {COUNTRY_OPTIONS
                        .filter((c) => c.toLowerCase().includes(countrySearchQuery.toLowerCase()))
                        .map((country) => {
                          const isSelected = selectedCountry === country;
                          return (
                            <div
                              key={country}
                              onClick={() => {
                                setSelectedCountry(country);
                                setTempCountry(country);
                                setIsCountryOpen(false);
                              }}
                              className={`flex flex-row items-center p-3 gap-3 w-full h-[44px] rounded-[6px] cursor-pointer transition-colors ${isSelected ? "bg-brand-primary/10" : "hover:bg-slate-50"
                                }`}
                            >
                              {/* Radio Input */}
                              <div
                                className={`flex items-center justify-center shrink-0 transition-all ${isSelected
                                  ? "w-[18px] h-[18px] bg-brand-primary rounded-full"
                                  : "w-[16px] h-[16px] bg-white border border-[#D1D5DB] rounded-full"
                                  }`}
                              >
                                {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                              </div>

                              {/* Label */}
                              <span
                                className={`font-['Plus_Jakarta_Sans'] text-sm leading-5 ${isSelected ? "font-medium text-[#334155]" : "font-normal text-[#334155]"
                                  }`}
                              >
                                {country}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                    <div className="h-6"></div>
                  </div>
                )}

              </div>

            </div>

          </div>

        </div>

        {/* RIGHT COLUMN SIDEBAR (~32% width -> lg:col-span-4) */}
        <div className="lg:col-span-4 lg:sticky lg:top-[96px] h-fit flex flex-col gap-6">

          {/* Sidebar Card 1: Visibility */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-4">
            <h3 className="font-bold text-base text-slate-900">Visibility</h3>

            <div className="space-y-3">
              {/* Option 1: Public */}
              <div
                onClick={() => setVisibility("public")}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${visibility === "public"
                  ? "bg-brand-primary/10 border-brand-primary/30 text-slate-900"
                  : "bg-white border-slate-100 text-slate-600 hover:bg-slate-50"
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 ${visibility === "public" ? "border-brand-primary bg-brand-primary" : "border-slate-300"
                    }`}
                >
                  {visibility === "public" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-slate-900">Public</span>
                  <span className="text-xs text-slate-500 font-medium">Everyone can see and apply</span>
                </div>
              </div>

              {/* Option 2: Private */}
              {/* <div
                onClick={() => setVisibility("private")}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${visibility === "private"
                  ? "bg-brand-primary/10 border-brand-primary/30 text-slate-900"
                  : "bg-white border-slate-100 text-slate-600 hover:bg-slate-50"
                  }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 ${visibility === "private" ? "border-brand-primary bg-brand-primary" : "border-slate-300"
                    }`}
                >
                  {visibility === "private" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-slate-900">Private</span>
                  <span className="text-xs text-slate-500 font-medium">Invite only</span>
                </div>
              </div> */}
            </div>
          </div>

          {/* Sidebar Card 2: More Options */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col gap-4">
            <h3 className="font-bold text-base text-slate-900">More Options</h3>

            <div className="space-y-2.5">

              {/* Option 1: Pause Project */}
              <button
                type="button"
                onClick={() => handleStatusChange("closed")}
                className="w-full p-3 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-3 text-left cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0 text-brand-primary group-hover:scale-105 transition-transform">
                  <Pause className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-slate-900">Pause Project</span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Temporarily stop receiving applications
                  </span>
                </div>
              </button>

              {/* Option 2: Close Project */}
              <button
                type="button"
                onClick={() => handleStatusChange("closed")}
                className="w-full p-3 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-3 text-left cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0 text-red-500 group-hover:scale-105 transition-transform">
                  <Ban className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-slate-900">Close Project</span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Mark this project as closed
                  </span>
                </div>
              </button>

              {/* Option 3: Duplicate Project */}
              <button
                type="button"
                onClick={() => toast.success("Project duplicated successfully!")}
                className="w-full p-3 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-3 text-left cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600 group-hover:scale-105 transition-transform">
                  <Copy className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-slate-900">Duplicate Project</span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Create a new project using these details
                  </span>
                </div>
              </button>

              {/* Option 4: Delete Project */}
              <button
                type="button"
                onClick={() => {
                  toast.warning("Are you sure you want to delete this project?", {
                    action: {
                      label: "Delete",
                      onClick: () => handleDeleteProject(),
                    },
                    duration: 5000,
                  });
                }}
                className="w-full p-3 rounded-xl hover:bg-red-50/50 transition-colors flex items-center gap-3 text-left cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0 text-red-600 group-hover:scale-105 transition-transform">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-red-600">Delete Project</span>
                  <span className="text-[11px] text-red-400 font-medium">
                    Permanently remove this project
                  </span>
                </div>
              </button>

            </div>

            {/* Note box */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-1">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Changes will take effect immediately after you save.</span>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
