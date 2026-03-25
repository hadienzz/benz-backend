import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { pointsService } from "./points.service";
import {
  PointsHistoryQuery,
  RecentPointActivitiesQuery,
} from "./points.schema";

const getCurrentUserPointBalance = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await pointsService.getCurrentUserPointBalance(req.user!.id);

    res.status(200).json({
      status: "success",
      message: "Point balance fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUserPointHistory = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as PointsHistoryQuery;
    const data = await pointsService.getCurrentUserPointHistory(req.user!.id, query);

    res.status(200).json({
      status: "success",
      message: "Point history fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getRecentPointActivities = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as RecentPointActivitiesQuery;
    const data = await pointsService.getRecentPointActivities(req.user!.id, query);

    res.status(200).json({
      status: "success",
      message: "Recent point activities fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const pointsController = {
  getCurrentUserPointBalance,
  getCurrentUserPointHistory,
  getRecentPointActivities,
};
