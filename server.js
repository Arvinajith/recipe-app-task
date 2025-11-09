// ============================================
// RECIPE MANAGEMENT API - MVC ARCHITECTURE
// ============================================

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// ============================================
// MIDDLEWARE
// ============================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// MODEL - Recipe Schema
// ============================================

const recipeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Recipe title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters long']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  ingredients: {
    type: [String],
    required: [true, 'Ingredients are required'],
    validate: {
      validator: function(v) {
        return v && v.length > 0;
      },
      message: 'At least one ingredient is required'
    }
  },
  instructions: {
    type: String,
    required: [true, 'Instructions are required']
  },
  prepTime: {
    type: Number,
    required: [true, 'Preparation time is required'],
    min: [0, 'Prep time cannot be negative']
  },
  cookTime: {
    type: Number,
    required: [true, 'Cook time is required'],
    min: [0, 'Cook time cannot be negative']
  },
  servings: {
    type: Number,
    required: [true, 'Servings is required'],
    min: [1, 'Servings must be at least 1']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: {
      values: ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Beverage', 'Appetizer'],
      message: '{VALUE} is not a valid category'
    }
  },
  difficulty: {
    type: String,
    required: [true, 'Difficulty level is required'],
    enum: {
      values: ['Easy', 'Medium', 'Hard'],
      message: '{VALUE} is not a valid difficulty level'
    }
  },
  imageUrl: {
    type: String,
    default: 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800'
  }
}, {
  timestamps: true
});

// Add index for better search performance
recipeSchema.index({ title: 'text', description: 'text', category: 1 });

const Recipe = mongoose.model('Recipe', recipeSchema);

// ============================================
// CONTROLLER - Business Logic
// ============================================

const RecipeController = {
  
  /**
   * Create a new recipe
   * @route POST /api/recipes
   */
  createRecipe: async (req, res) => {
    try {
      const recipe = new Recipe(req.body);
      await recipe.save();
      
      res.status(201).json({
        success: true,
        message: 'Recipe created successfully',
        data: recipe
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Error creating recipe',
        error: error.message
      });
    }
  },

  /**
   * Get all recipes with optional filtering
   * @route GET /api/recipes?category=Dessert&difficulty=Easy&search=cake
   */
  getAllRecipes: async (req, res) => {
    try {
      const { category, difficulty, search } = req.query;
      let query = {};

      // Apply filters
      if (category) query.category = category;
      if (difficulty) query.difficulty = difficulty;
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }

      const recipes = await Recipe.find(query)
        .sort({ createdAt: -1 })
        .lean();

      res.status(200).json({
        success: true,
        count: recipes.length,
        data: recipes
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching recipes',
        error: error.message
      });
    }
  },

  /**
   * Get single recipe by ID
   * @route GET /api/recipes/:id
   */
  getRecipeById: async (req, res) => {
    try {
      const recipe = await Recipe.findById(req.params.id);

      if (!recipe) {
        return res.status(404).json({
          success: false,
          message: 'Recipe not found'
        });
      }

      res.status(200).json({
        success: true,
        data: recipe
      });
    } catch (error) {
      if (error.kind === 'ObjectId') {
        return res.status(400).json({
          success: false,
          message: 'Invalid recipe ID format'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error fetching recipe',
        error: error.message
      });
    }
  },

  /**
   * Update recipe by ID
   * @route PUT /api/recipes/:id
   */
  updateRecipe: async (req, res) => {
    try {
      const recipe = await Recipe.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true
        }
      );

      if (!recipe) {
        return res.status(404).json({
          success: false,
          message: 'Recipe not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Recipe updated successfully',
        data: recipe
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors
        });
      }

      if (error.kind === 'ObjectId') {
        return res.status(400).json({
          success: false,
          message: 'Invalid recipe ID format'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error updating recipe',
        error: error.message
      });
    }
  },

  /**
   * Delete recipe by ID
   * @route DELETE /api/recipes/:id
   */
  deleteRecipe: async (req, res) => {
    try {
      const recipe = await Recipe.findByIdAndDelete(req.params.id);

      if (!recipe) {
        return res.status(404).json({
          success: false,
          message: 'Recipe not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Recipe deleted successfully',
        data: recipe
      });
    } catch (error) {
      if (error.kind === 'ObjectId') {
        return res.status(400).json({
          success: false,
          message: 'Invalid recipe ID format'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error deleting recipe',
        error: error.message
      });
    }
  }
};

// ============================================
// ROUTES (VIEW Layer)
// ============================================

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Recipe API is running',
    timestamp: new Date().toISOString()
  });
});

// Recipe routes
app.post('/api/recipes', RecipeController.createRecipe);
app.get('/api/recipes', RecipeController.getAllRecipes);
app.get('/api/recipes/:id', RecipeController.getRecipeById);
app.put('/api/recipes/:id', RecipeController.updateRecipe);
app.delete('/api/recipes/:id', RecipeController.deleteRecipe);

// 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ============================================
// DATABASE CONNECTION & SERVER START
// ============================================

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://ajithkumar:ajithkumar@cluster0.tyhgl76.mongodb.net/recipedb';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    console.log(`📊 Database: ${mongoose.connection.name}`);
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 API Base URL: http://localhost:${PORT}/api`);
      console.log(`\n🔗 Available Endpoints:`);
      console.log(`   GET    /api/health          - Health check`);
      console.log(`   POST   /api/recipes         - Create recipe`);
      console.log(`   GET    /api/recipes         - Get all recipes`);
      console.log(`   GET    /api/recipes/:id     - Get recipe by ID`);
      console.log(`   PUT    /api/recipes/:id     - Update recipe`);
      console.log(`   DELETE /api/recipes/:id     - Delete recipe`);
      console.log(`\n💡 Ready to accept requests!\n`);
    });
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  process.exit(1);
});