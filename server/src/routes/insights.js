import express from 'express';
import Habit from '../models/Habit.js';
import { buildInsights } from '../services/recommendationEngine.js';
const router=express.Router();
router.get('/',async(_req,res)=>{const habits=await Habit.find({}).sort({createdAt:-1});res.json(buildInsights(habits));});
router.post('/recovery/:id',async(req,res)=>{const habit=await Habit.findById(req.params.id);if(!habit)return res.status(404).json({message:'Habit not found.'});const reason=String(req.body.reason||'Busy schedule').slice(0,120);const suggestions={ 'Busy schedule':'Move the habit to a quieter 15-minute window.','Forgot':'Keep the reminder enabled and add a second gentle reminder.','Low motivation':'Try a two-minute version to lower the starting effort.','Too difficult':'Reduce the goal temporarily, then build up gradually.','Other':'Choose one small next action and schedule it realistically.'};res.json({habitId:String(habit._id),reason,suggestion:suggestions[reason]||suggestions.Other,createdAt:new Date().toISOString()});});
export default router;
