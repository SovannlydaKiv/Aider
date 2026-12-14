export type Role = 'client' | 'helper' | 'admin'
export type Availability = 'full_time' | 'part_time' | 'whenever_needed'
export type Experience = 'none' | 'some' | 'degree'
export type Urgency = 'low' | 'normal' | 'urgent'
export type JobStatus = 'open' | 'filled' | 'completed'
export type ApplicationStatus = 'pending' | 'accepted' | 'declined'
export type Status = 'idle' | 'loading' | 'success' | 'error'

export interface HelperProfile {
  id: number
  userId: number
  name: string
  experience: Experience
  degrees: string[]
  availability: Availability
  district: string
  bio: string
}

export interface JobApplication {
  id: number
  jobId: number
  helperId: number
  status: ApplicationStatus
  appliedAt: string
  job?: {
    id: number
    title: string
    description?: string
    timeType?: Availability
    urgency?: Urgency
    clientId: number
    status: JobStatus
    district: string
    client?: { id: number; name: string; email: string }
  }
  helper?: {
    id: number
    name: string
    email: string
    helperProfile?: {
      id: number
      experienceLevel: Experience
      degrees: string[]
      availability: Availability
      district: string
      bio: string
    } | null
  }
}

export interface JobPosting {
  id: number
  clientId: number
  title: string
  description: string
  timeType: Availability
  urgency: Urgency
  district: string
  status: JobStatus
  createdAt: string
  client?: { id: number; name: string }
  _count?: { applications: number }
  applications?: JobApplication[]
}

export type NewJob = Omit<JobPosting, 'id' | 'client' | '_count' | 'applications'>

export interface ReviewItem {
  id: number
  clientId: number
  helperId: number
  jobId: number
  ratingScore: number
  comment: string
  createdAt: string
  client?: { id: number; name: string }
  helper?: { id: number; name: string }
  job?: { id: number; title: string }
}
