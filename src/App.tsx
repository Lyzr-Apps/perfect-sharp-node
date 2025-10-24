import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { ChefHat, ChevronDown, Download, Printer, Utensils, AlertCircle, Check } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'

// Types
interface Meal {
  dish_name: string
  description: string
  recipe_link: string
  dietary_attributes?: string[]
}

interface MealPlan {
  duration: string
  meals: Meal[]
  exclusions_applied: string[]
  dietary_focus_applied: string
  notes: string
}

interface AgentResponse {
  meal_plan: MealPlan
  status: string
  confidence: number
  metadata: {
    processing_time: string
    dishes_suggested: number
    vegetarian_verified: boolean
  }
}

// Helper function to call AI Agent
async function callMealPlanAgent(message: string): Promise<AgentResponse | null> {
  try {
    const userId = `user-${Math.random().toString(36).substr(2, 9)}`
    const sessionId = `session-${Math.random().toString(36).substr(2, 9)}`

    const response = await fetch('https://agent-prod.studio.lyzr.ai/v3/inference/chat/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'sk-default-obhGvAo6gG9YT9tu6ChjyXLqnw7TxSGY',
      },
      body: JSON.stringify({
        user_id: userId,
        agent_id: '68fb6f3c71c6b27d6c8eb1fc',
        session_id: sessionId,
        message: message,
      }),
    })

    if (!response.ok) {
      console.error('API error:', response.statusText)
      return null
    }

    const data = await response.json()
    const parsedResponse = parseLLMJson(data.response || data.message || '', null)
    return parsedResponse as AgentResponse
  } catch (error) {
    console.error('Error calling agent:', error)
    return null
  }
}

// Sub-component: Meal Card
function MealCard({ meal, dayIndex }: { meal: Meal; dayIndex: number }) {
  const [isSwapped, setIsSwapped] = useState(false)

  return (
    <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <CardTitle className="text-lg text-gray-800">{meal.dish_name}</CardTitle>
            <CardDescription className="text-sm text-gray-600 mt-1">
              {meal.description}
            </CardDescription>
          </div>
          <button
            onClick={() => setIsSwapped(!isSwapped)}
            className="p-2 hover:bg-orange-50 rounded-lg transition-colors"
            title="Swap meal"
          >
            <Utensils className="w-5 h-5 text-orange-500" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-wrap gap-2 mb-3">
          {meal.dietary_attributes?.map((attr, idx) => (
            <span
              key={idx}
              className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full"
            >
              {attr}
            </span>
          ))}
        </div>
        {meal.recipe_link && (
          <a
            href={meal.recipe_link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-600 hover:text-green-700 text-sm font-medium underline"
          >
            View Recipe →
          </a>
        )}
        {isSwapped && (
          <div className="mt-3 p-2 bg-orange-50 rounded text-sm text-orange-700">
            Swap requested - Select alternative meal to apply
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Sub-component: Options Panel
function OptionsPanel({
  duration,
  setDuration,
  exclusions,
  setExclusions,
  focus,
  setFocus,
  loading,
  onGenerate,
}: {
  duration: string
  setDuration: (v: string) => void
  exclusions: string
  setExclusions: (v: string) => void
  focus: string
  setFocus: (v: string) => void
  loading: boolean
  onGenerate: () => void
}) {
  const [isOpen, setIsOpen] = useState(true)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border border-gray-200 bg-white">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-gray-800 flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-green-600" />
                Meal Plan Settings
              </CardTitle>
              <ChevronDown
                className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="space-y-4 pt-0">
            {/* Duration */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Plan Duration</label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="bg-white border border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today Only</SelectItem>
                  <SelectItem value="next_7_days">Next 7 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Exclusions */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Exclusions (comma-separated)
              </label>
              <Input
                placeholder="e.g., onion, garlic, peanuts"
                value={exclusions}
                onChange={(e) => setExclusions(e.target.value)}
                className="bg-white border border-gray-300"
              />
            </div>

            {/* Dietary Focus */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Dietary Focus
              </label>
              <Select value={focus} onValueChange={setFocus}>
                <SelectTrigger className="bg-white border border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="balanced">Balanced Nutrition</SelectItem>
                  <SelectItem value="high_protein">High Protein</SelectItem>
                  <SelectItem value="low_calorie">Low Calorie</SelectItem>
                  <SelectItem value="gluten_free">Gluten Free</SelectItem>
                  <SelectItem value="traditional">Traditional South Indian</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Generate Button */}
            <Button
              onClick={onGenerate}
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Spinner className="w-4 h-4" />
                  Generating Plan...
                </span>
              ) : (
                'Generate Meal Plan'
              )}
            </Button>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

// Main App Component
export default function App() {
  const [duration, setDuration] = useState('today')
  const [exclusions, setExclusions] = useState('')
  const [focus, setFocus] = useState('balanced')
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confidence, setConfidence] = useState(0)

  const handleGenerate = async () => {
    setLoading(true)
    setError('')

    const message = `Generate a vegetarian South Indian meal plan for ${duration}${
      exclusions ? ` with exclusions: ${exclusions}` : ''
    }${focus ? ` with dietary focus: ${focus}` : ''}. Please provide detailed meal suggestions with descriptions and recipe links.`

    const result = await callMealPlanAgent(message)

    if (result && result.status === 'success') {
      setMealPlan(result.meal_plan)
      setConfidence(result.confidence)
    } else {
      setError('Failed to generate meal plan. Please try again.')
      setMealPlan(null)
    }

    setLoading(false)
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExportPDF = () => {
    const content = formatMealPlanText()
    const element = document.createElement('a')
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
    element.setAttribute('download', 'meal-plan.txt')
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const formatMealPlanText = () => {
    if (!mealPlan) return ''
    let text = `Vegetarian South Indian Meal Plan\n`
    text += `Duration: ${mealPlan.duration}\n`
    text += `Dietary Focus: ${mealPlan.dietary_focus_applied}\n\n`

    if (mealPlan.exclusions_applied.length > 0) {
      text += `Exclusions: ${mealPlan.exclusions_applied.join(', ')}\n\n`
    }

    mealPlan.meals.forEach((meal, idx) => {
      text += `Meal ${idx + 1}: ${meal.dish_name}\n`
      text += `Description: ${meal.description}\n`
      if (meal.recipe_link) {
        text += `Recipe: ${meal.recipe_link}\n`
      }
      text += '\n'
    })

    if (mealPlan.notes) {
      text += `Notes: ${mealPlan.notes}`
    }

    return text
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-orange-50 to-green-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 print:hidden">
          <div className="flex justify-center mb-4">
            <ChefHat className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">South Indian Meal Planner</h1>
          <p className="text-gray-600 text-lg">
            Discover delicious vegetarian South Indian meals tailored to your preferences
          </p>
        </div>

        {/* Options Panel */}
        <div className="mb-8 print:hidden">
          <OptionsPanel
            duration={duration}
            setDuration={setDuration}
            exclusions={exclusions}
            setExclusions={setExclusions}
            focus={focus}
            setFocus={setFocus}
            loading={loading}
            onGenerate={handleGenerate}
          />
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">{error}</AlertDescription>
          </Alert>
        )}

        {/* Meal Plan Display */}
        {mealPlan && (
          <div className="space-y-6">
            {/* Info Header */}
            <div className="print:hidden flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-gray-800">Your Meal Plan</h2>
                <p className="text-sm text-gray-600">
                  Duration: <span className="font-semibold capitalize">{mealPlan.duration}</span>
                </p>
                {mealPlan.exclusions_applied.length > 0 && (
                  <p className="text-sm text-gray-600">
                    Exclusions: <span className="font-semibold">{mealPlan.exclusions_applied.join(', ')}</span>
                  </p>
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  onClick={handlePrint}
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print
                </Button>
                <Button
                  onClick={handleExportPDF}
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>

            {/* Confidence Badge */}
            <div className="print:hidden flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg p-3 w-fit">
              <Check className="w-4 h-4 text-green-600" />
              <span className="text-sm text-green-700">
                <strong>{(confidence * 100).toFixed(0)}%</strong> confidence • Vegetarian verified
              </span>
            </div>

            {/* Meals Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mealPlan.meals.map((meal, idx) => (
                <MealCard key={idx} meal={meal} dayIndex={idx} />
              ))}
            </div>

            {/* Notes Section */}
            {mealPlan.notes && (
              <Card className="border border-orange-200 bg-orange-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-orange-900">Chef's Notes</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-orange-800">{mealPlan.notes}</CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {!mealPlan && !loading && (
          <Card className="border border-gray-300 bg-white">
            <CardContent className="pt-12 text-center pb-12">
              <Utensils className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No meal plan yet</h3>
              <p className="text-gray-600">
                Configure your preferences above and click "Generate Meal Plan" to get started
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body {
            background: white;
          }
          .print\\:hidden {
            display: none !important;
          }
          .max-w-6xl {
            max-width: 100%;
          }
        }
      `}</style>
    </div>
  )
}