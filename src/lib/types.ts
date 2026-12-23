export type DuelStatus = 'open' | 'judging' | 'closed'

export interface Profile {
  id: string
  display_name: string
  country: string
}

export interface League {
  id: string
  name: string
  invite_code: string
  currency: string
  default_budget: number
  created_by: string
  created_at: string
}

export interface Member {
  league_id: string
  user_id: string
  role: 'admin' | 'member'
  joined_at: string
}

export interface Duel {
  id: string
  league_id: string
  ingredient_id: string
  ingredient_name: string
  budget: number
  starts_at: string
  cook_deadline: string
  status: DuelStatus
  countries: string[]
  pool_size: number
  created_by: string
  created_at: string
}

export interface Entry {
  id: string
  duel_id: string
  user_id: string
  title: string
  ingredients: string
  steps: string
  cost: number | null
  photo_path: string | null
  notes: string
  created_at: string
  updated_at: string
}

export interface Rating {
  id: string
  entry_id: string
  rater_id: string
  taste: number
  presentation: number
  creativity: number
  comment: string
  created_at: string
}

/** Something a chef bought for a duel. Private to them until judging starts. */
export interface Purchase {
  id: string
  duel_id: string
  user_id: string
  name: string
  quantity: string
  price: number
  /** false = bought for a trial run only, not part of the final dish's cost */
  in_dish: boolean
  created_at: string
}

/** A recipe tried out before the final plate. Private to its chef until judging starts. */
export interface RecipeTest {
  id: string
  duel_id: string
  user_id: string
  title: string
  recipe: string
  notes: string
  created_at: string
}

/** Something a chef wants to try, without a recipe. Private to them until judging starts. */
export interface Idea {
  id: string
  duel_id: string
  user_id: string
  title: string
  done: boolean
  /** 1..10, null until marked */
  score: number | null
  feedback: string
  created_at: string
}
